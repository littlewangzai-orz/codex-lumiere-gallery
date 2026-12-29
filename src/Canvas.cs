using System;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Map=System.Collections.Generic.Dictionary<string,object>;

// Two local WebViews. Neither exposes host objects, external navigation,
// inbound files, remote debugging, browser permissions or a network service.
internal static class WebPolicy {
    // Each compiled build has its own HTTPS origin. A previous build's
    // cached JS cannot be paired with a new native message handler.
    public static readonly string Host="b"+typeof(WebPolicy).Module.ModuleVersionId.ToString("N")+".lumiere.example";
    public static string Page(bool canvas){return "https://"+Host+(canvas?"/canvas.html":"/index.html");}
    public static void Local(CoreWebView2 core,string directory,bool canvas) {
        core.Settings.AreDevToolsEnabled=false;
        core.Settings.AreDefaultContextMenusEnabled=false;
        core.Settings.AreHostObjectsAllowed=false;
        core.Settings.IsStatusBarEnabled=false;
        core.Settings.IsZoomControlEnabled=false;
        core.Settings.AreDefaultScriptDialogsEnabled=false;
        core.Settings.IsSwipeNavigationEnabled=false;
        core.Settings.IsPasswordAutosaveEnabled=false;
        core.Settings.IsGeneralAutofillEnabled=false;
        core.Settings.AreBrowserAcceleratorKeysEnabled=false;
        core.SetVirtualHostNameToFolderMapping(Host,directory,CoreWebView2HostResourceAccessKind.Deny);
        core.NavigationStarting+=(s,e)=>{if(e.Uri!=Page(canvas))e.Cancel=true;};
        core.FrameNavigationStarting+=(s,e)=>{e.Cancel=true;};
        core.NewWindowRequested+=(s,e)=>{e.Handled=true;};
        core.PermissionRequested+=(s,e)=>{e.State=CoreWebView2PermissionState.Deny;};
        core.DownloadStarting+=(s,e)=>{e.Cancel=true;};
        core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
        core.WebResourceRequested+=(s,e)=>{
            if(!Allowed(e.Request.Uri,e.Request.Method))
                e.Response=core.Environment.CreateWebResourceResponse(null,403,"Local resources only","Content-Length: 0");
        };
    }
    public static bool Allowed(string address,string method){
        Uri uri;
        return method=="GET"&&Uri.TryCreate(address,UriKind.Absolute,out uri)&&
            uri.Scheme=="https"&&uri.Host==Host&&uri.IsDefaultPort&&uri.UserInfo==""&&uri.Query==""&&
            System.Text.RegularExpressions.Regex.IsMatch(uri.AbsolutePath,@"^/(?:[a-z-]+\.(?:html|js|css|json)|art/[a-z0-9-]+\.jpg)$");
    }
}
internal sealed partial class Canvas : IDisposable {
    readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=8192,RecursionLimit=5};
    readonly TaskCompletionSource<bool> ready=new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
    readonly Timer timer=new Timer{Interval=160};
    readonly string registered;
    readonly Action failure;
    TaskCompletionSource<bool> ack;
    Composition layer;
    CoreWebView2CompositionController controller;
    bool disposed,painted,presented,paused=true;
    IntPtr lastWindow;
    uint owner;
    int sequence,elapsed;
    Surface kind;
    Rectangle rect;
    public Surface LastShown {get;private set;}
    public bool SawCodex {get;private set;}
    public bool SawSkydive {get;private set;}
    public bool Visible {get{return !disposed&&layer!=null&&layer.Visible;}}
    public bool PassThrough {get{return !disposed&&layer!=null&&layer.PassThrough;}}
    public Surface Displaying {get{return Visible?kind:Surface.None;}}
    public Canvas(string exe,Action onFailure){
        registered=exe;failure=onFailure;
        timer.Tick+=(s,e)=>Refresh();
    }
    public async Task Initialize(string profile,string directory){
        var env=await CoreWebView2Environment.CreateAsync(null,profile);
        if(disposed)throw new ObjectDisposedException("canvas");
        layer=new Composition();
        var c=await env.CreateCoreWebView2CompositionControllerAsync(layer.Handle);
        if(disposed){c.Close();throw new ObjectDisposedException("canvas");}
        controller=c;layer.Attach(c);layer.SizeTo(new Size(1200,800));
        var core=c.CoreWebView2;
        WebPolicy.Local(core,directory,true);
        core.ProcessFailed+=(s,e)=>Fail();
        core.WebMessageReceived+=(s,e)=>{
            if(disposed||e.Source!=WebPolicy.Page(true))return;
            try{
                var m=json.Deserialize<Map>(e.WebMessageAsJson);
                string status=Convert.ToString(m["status"]);
                if(status=="ready"){ready.TrySetResult(true);return;}
                if(ack!=null&&Convert.ToInt32(m["sequence"])==sequence)ack.TrySetResult(status=="painted");
            }catch{Fail();}
        };
        core.Navigate(WebPolicy.Page(true));
        await Wait(ready.Task);
    }
    static async Task Wait(Task<bool> task){
        if(await Task.WhenAny(task,Task.Delay(11000))!=task||!(await task))
            throw new InvalidOperationException("Canvas unavailable");
    }
    public async Task Paint(string id,Options options){
        if(disposed||controller==null)throw new InvalidOperationException();
        // A hidden controller throttles image.decode, even on the first
        // frame. Warm just this local view without showing its native window.
        controller.IsVisible=true;
        var signal=new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
        ack=signal;
        controller.CoreWebView2.PostWebMessageAsJson(json.Serialize(new{
            action="show",sequence=++sequence,id=id,config=new{
                strength=options.strength,reading=options.reading,input=options.input,left=options.left,
                right=options.right,blur=options.blur,motion=options.motion,effects=options.effects,
                layout=options.layout,tone=options.tone,adaptive=options.adaptive,transparency=options.transparency
            }}));
        await Wait(signal.Task);
        if(disposed)throw new ObjectDisposedException("canvas");
        painted=true;
        if(registered!=null){timer.Start();Refresh();}
    }
    void Pause(bool value,bool force){
        if(value==paused&&!force)return;
        paused=value;
        controller.CoreWebView2.PostWebMessageAsJson(json.Serialize(new{action="visibility",
            paused=value,compact=kind==Surface.Skydive}));
    }
    void Idle(){
        bool loading=ack!=null&&!ack.Task.IsCompleted;
        if(layer.Visible||(!loading&&controller.IsVisible))layer.Hide(loading);
        Pause(true,false);presented=false;rect=Rectangle.Empty;timer.Interval=170;
    }
    void Refresh(){
        if(disposed||!painted)return;
        try{
            var h=Target.GetForegroundWindow();
            var pid=Target.Owner(h);
            // Check on every foreground change, and periodically in case
            // the OS has reused both IDs. Do not cache other application data.
            if(h!=lastWindow||pid!=owner||elapsed>=2000){
                if(layer.Visible&&(lastWindow!=h||pid!=owner))Idle();
                kind=Target.Identify(h,registered);lastWindow=h;owner=pid;elapsed=0;
            }
            elapsed+=timer.Interval;
            if(kind==Surface.None||SystemInformation.HighContrast){Idle();return;}
            var bounds=Target.Frame(h,kind);
            if(bounds.IsEmpty||Target.GetForegroundWindow()!=h||Target.Owner(h)!=owner){Idle();return;}
            if(ack!=null&&!ack.Task.IsCompleted)return;
            if(!layer.Visible||bounds!=rect){
                double scale=Math.Max(96,Target.GetDpiForWindow(h))/96d;
                controller.ShouldDetectMonitorScaleChanges=false;controller.RasterizationScale=scale;
                Pause(false,true);
                presented=false;layer.Place(bounds,h);rect=bounds;
                if(!layer.Visible||!layer.PassThrough)throw new InvalidOperationException();
            }
            if((LastShown!=kind||!presented)&&Target.Presented(h,layer.Handle,bounds)){
                LastShown=kind;presented=true;
                if(kind==Surface.Codex)SawCodex=true;
                if(kind==Surface.Skydive)SawSkydive=true;
            }
            timer.Interval=70;
        }catch{Fail();}
    }
    void Fail(){
        if(disposed)return;
        Dispose();if(failure!=null)failure();
    }
    public void Dispose(){
        if(disposed)return;disposed=true;
        timer.Stop();timer.Dispose();
        if(layer!=null)layer.Dispose();
        controller=null;ready.TrySetResult(false);
        if(ack!=null)ack.TrySetResult(false);
    }
}
