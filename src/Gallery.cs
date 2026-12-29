using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Timer=System.Windows.Forms.Timer;
using Map=System.Collections.Generic.Dictionary<string,object>;
[assembly:System.Reflection.AssemblyVersion("0.2.0.1")]
[assembly:System.Reflection.AssemblyFileVersion("0.2.0.1")]
[assembly:System.Reflection.AssemblyProduct("拾光画廊")]

public class Painting {
 public string id,artist,title,period,file,source;
}
public class Options {
 public bool linked=false,auto=true,twice=true,motion=true,adaptive=true;
 public int sunrise=420,sunset=1140,strength=78,transparency=38;
 public int layoutVersion=2,left=20,right=18,reading=12,input=12,effects=65,blur=4;
 public string tone="system",layout="both";
 public string artist="全部",current="",slot="",anchor="";
 // Field defaults still apply to missing fields in older settings.
 public static Options Balanced(){
   return new Options{strength=82,left=18,right=16,reading=12,input=10,effects=68,blur=5};
 }
 public bool Valid(){
   DateTime ignored;
   return (anchor==""||DateTime.TryParseExact(anchor,"yyyy-MM-dd",System.Globalization.CultureInfo.InvariantCulture,
      System.Globalization.DateTimeStyles.None,out ignored))&&
     new[]{"light","dark","system"}.Contains(tone)&&new[]{"both","left","center"}.Contains(layout)&&
     new[]{"全部","梵高","莫奈","穆夏"}.Contains(artist)&&sunrise>=0&&sunrise<1440&&(!twice||sunrise<sunset)&&sunset>=0&&sunset<1440&&
     new[]{strength,transparency,left,right,reading,input,effects}.All(n=>n>=0&&n<=100)&&blur>=0&&blur<=14;
 }
}
public class Plan {
 public string slot,next,period,id;
 public static Plan Get(Options op,Painting[] works,DateTime now){
    int t=now.Hour*60+now.Minute;
    var date=now.Date.AddDays(t<op.sunrise?-1:0);
    bool day=t>=op.sunrise&&t<op.sunset;
    var mode=op.twice?(day?"day":"night"):"daily";
    var when=date.AddDays(1).AddMinutes(op.sunrise);
    if(op.twice&&day)when=date.AddMinutes(op.sunset);
    var list=works.Where(p=>(!op.twice||p.period==mode)&&(op.artist=="全部"||p.artist==op.artist)).ToArray();
    if(list.Length==0)list=works.Where(p=>op.artist=="全部"||p.artist==op.artist).ToArray();
    if(list.Length==0)list=works;
    DateTime start=DateTime.ParseExact(op.anchor,"yyyy-MM-dd",System.Globalization.CultureInfo.InvariantCulture);
    int n=((date-start).Days%list.Length+list.Length)%list.Length;
    return new Plan{slot=date.ToString("yyyy-MM-dd")+"/"+mode,next=(when.Date==now.Date?"今天 ":"明天 ")+when.ToString("HH:mm"),period=day?"day":"night",id=list[n].id};
 }
}
class Gallery:ApplicationContext {
 static readonly string root=AppDomain.CurrentDomain.BaseDirectory;
 static readonly string web=Path.Combine(root,"web");
 static readonly string local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
 static readonly string store=Path.Combine(local,"LumiereGallery020");
 static readonly string profile=Path.Combine(store,"WebView");
 static string registered;
 Canvas canvas;
 bool dotRequested,dotForeground,dotResponsive;
 bool Linked(){return canvas!=null;}
 static string Connection(){return registered!=null?"online":"offline";}
 static bool Legacy(){return Directory.Exists(Path.Combine(local,@"Programs\CodexLumiere"))||
    Directory.Exists(Path.Combine(local,"CodexDreamSkin"))||Directory.Exists(Path.Combine(local,"LumiereGalleryBeta","engine"));}
 static readonly string settings=Path.Combine(store,"settings.json");
 static readonly string shortcut=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup),"Lumiere Gallery 0.2.lnk");
 static readonly UTF8Encoding utf8=new UTF8Encoding(false);
 static JavaScriptSerializer json=new JavaScriptSerializer();
 static Painting[] works;
 static EventWaitHandle signal;
 static bool smoke;
 Form form;
 WebView2 view;
 NotifyIcon tray;
 Timer timer=new Timer(),watch=new Timer();
 bool busy,ready,quitting;
 Options op;
 string lastError="",lastStatus="";
 DateTime retry=DateTime.MinValue;
 [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr value);
 public static string Read(string file){return File.ReadAllText(file,Encoding.UTF8);}
 static void Write(string path,string value){
   string tmp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
   File.WriteAllText(tmp,value,utf8);
   if(File.Exists(path)) File.Replace(tmp,path,null);else File.Move(tmp,path);
 }
 void Save(){
   var data=json.Deserialize<Map>(json.Serialize(op));
   data.Remove("linked"); // Enabling the desktop layer lasts for this session only.
   Write(settings,json.Serialize(data));
 }
 static string Str(Map m,string key){return m!=null&&m.ContainsKey(key)?Convert.ToString(m[key]):"";}
 static string snapshot;
 static int result;
 Options ReadOptions(){
   if(smoke||!File.Exists(settings))return Options.Balanced();
   try{
     if(new FileInfo(settings).Length>32768)throw new InvalidDataException();
     var options=json.Deserialize<Options>(Read(settings));
     if(options==null||!options.Valid())throw new InvalidDataException();
     if(!works.Any(a=>a.id==options.current)){options.current="";options.slot="";}
     options.linked=false;
     return options;
   }catch{
     // Keep a malformed settings file for local recovery. Never overwrite
     // another version's settings, or enable a canvas on recovery.
     File.Move(settings,settings+"."+Guid.NewGuid().ToString("N")+".bak");
     lastError="已备份异常设置，并恢复画廊默认值。";
     return Options.Balanced();
   }
 }
 static bool Startup(){return File.Exists(shortcut);}
 static bool SourceAllowed(string url) {
   Uri u;
   if(!Uri.TryCreate(url,UriKind.Absolute,out u)||u.Scheme!="https"||!u.IsDefaultPort||u.UserInfo!=""||u.Query!="")return false;
   return (u.Host=="commons.wikimedia.org"&&u.AbsolutePath.StartsWith("/wiki/File:",StringComparison.Ordinal))||
          (u.Host=="www.nga.gov"&&u.AbsolutePath.StartsWith("/artworks/",StringComparison.Ordinal))||
          (u.Host=="www.getty.edu"&&u.AbsolutePath.StartsWith("/art/collection/object/",StringComparison.Ordinal));
 }
 static void StartWithLogin(bool enable){
   if(Startup()==enable)return;
   dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
   dynamic lnk=shell.CreateShortcut(shortcut);
   if(enable){
     lnk.TargetPath=Application.ExecutablePath;lnk.Arguments="--tray";lnk.WorkingDirectory=root;
     lnk.Description="拾光画廊 · 根据本地时间更新 Codex 壁纸";lnk.IconLocation=Application.ExecutablePath+",0";lnk.Save();
   }else if(string.Equals((string)lnk.TargetPath,Application.ExecutablePath,StringComparison.OrdinalIgnoreCase))File.Delete(shortcut);
   else throw new Exception("同名启动项由其他程序创建，未作改动。");
 }
 static int Test(){
   if(works.Length==0 || works.Select(a=>a.id).Distinct().Count()!=works.Length)return 2;
   foreach(var a in works){
     if(!System.Text.RegularExpressions.Regex.IsMatch(a.id,"^[a-z0-9-]+$")||a.file!=a.id+".jpg"||
        !File.Exists(Path.Combine(web,"art",a.file))||!SourceAllowed(a.source))return 3;
     using(var img=Image.FromFile(Path.Combine(web,"art",a.file)))if(img.Width<300||img.Height<300)return 4;
   }
   var opt=Options.Balanced();opt.anchor="2026-12-27";
   foreach(string artist in new[]{"全部","梵高","莫奈","穆夏"}){
     opt.artist=artist;
     foreach(bool twice in new[]{true,false}){
       opt.twice=twice;
       var seen=new HashSet<string>();
       for(int i=-2;i<128;i++){
         var t=new DateTime(2026,12,27,7,0,0).AddHours(12*i);
         var p=Plan.Get(opt,works,t);
         var art=works.Single(a=>a.id==p.id);
         if((twice&&art.period!=p.period)||(artist!="全部"&&artist!=art.artist))return 5;
         seen.Add(art.id);
       }
       if(seen.Count!=works.Count(a=>artist=="全部"||a.artist==artist))return 6;
     }
   }
   return 0;
 }
 [STAThread] static int Main(string[] args){
   try{
    SetProcessDpiAwarenessContext(new IntPtr(-4));
    Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
    if(!Bundle.Valid(root))throw new InvalidDataException("文件校验失败，请重新解压完整的发行包。");
    works=json.Deserialize<Painting[]>(Read(Path.Combine(web,"catalog.json")));
    if(args.Contains("--test"))return Test();
    smoke=args.Contains("--smoke");
    registered=Target.Registration();
    if(smoke){snapshot=Path.Combine(root,"smoke.png");result=7;}
    else Directory.CreateDirectory(store);
    bool first;string token=@"Local\LumiereGallery020."+Environment.UserName+(smoke?".smoke":"");
    using(var guard=new Mutex(true,token,out first))
    using(signal=new EventWaitHandle(false,EventResetMode.AutoReset,token+".Show")){
      if(!first){if(!args.Contains("--tray"))signal.Set();return 0;}
      Application.Run(new Gallery(args));
    }
    return result;
   }catch(Exception e){if(!args.Contains("--smoke")&&!args.Contains("--test"))MessageBox.Show("启动出错，请检查画廊文件。\n"+e.Message,"拾光画廊");return 1;}
 }
 public Gallery(string[] args){
    op=ReadOptions();
    if(!op.Valid())throw new Exception("请检查画廊设置。");
    if(op.anchor=="")op.anchor=DateTime.Today.AddDays(DateTime.Now.TimeOfDay.TotalMinutes<op.sunrise?-1:0).ToString("yyyy-MM-dd",System.Globalization.CultureInfo.InvariantCulture);
    if(smoke){op.current=args.Contains("--almond")?"almond":works[0].id;ShowGallery();return;}
    tray=new NotifyIcon{Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath),Text="拾光画廊 · Codex",Visible=true};
    var menu=new ContextMenuStrip();
    menu.Items.Add("打开拾光画廊",null,(s,e)=>ShowGallery());
    menu.Items.Add("下一幅画",null,async(s,e)=>await Command(new Map{{"cmd","next"}}));
    menu.Items.Add("关闭画层",null,async(s,e)=>{if(Linked())await Command(new Map{{"cmd","restore"}});});
    menu.Items.Add("打开 Dot / Skydive",null,async(s,e)=>await Command(new Map{{"cmd","skydive"}}));
    menu.Items.Add("退出画廊并停止轮换",null,(s,e)=>Quit());
    tray.ContextMenuStrip=menu;tray.DoubleClick+=(s,e)=>ShowGallery();
    watch.Interval=500;watch.Tick+=(s,e)=>{if(signal.WaitOne(0))ShowGallery();};watch.Start();
    timer.Interval=15000;timer.Tick+=async(s,e)=>await Tick();timer.Start();
    if(!args.Contains("--tray"))ShowGallery();
    WatchNow();
 }
 async void WatchNow(){await Tick();}
 void Quit(){
   if(busy){if(tray!=null)tray.ShowBalloonTip(1800,"拾光画廊","正在更新壁纸，请稍后再退出。",ToolTipIcon.Info);return;}
   quitting=true;StopCanvas();timer.Stop();watch.Stop();if(tray!=null){tray.Visible=false;tray.Dispose();}
   if(form!=null)form.Close();ExitThread();
 }
 async void ShowGallery(){
   if(form!=null&&!form.IsDisposed){if(form.WindowState==FormWindowState.Minimized)form.WindowState=FormWindowState.Normal;form.Show();form.Activate();return;}
   var w=new Form();form=w;
    w.Activated+=(s,e)=>{if(ready&&!quitting)Send("");};
   w.Text="拾光画廊   ·   Lumière Gallery    /    Windows 0.2.0 Beta";w.Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
   w.StartPosition=FormStartPosition.CenterScreen;w.BackColor=Color.FromArgb(248,247,242);
   double scale=w.DeviceDpiCompat()/96.0;var bounds=Screen.PrimaryScreen.WorkingArea;
   w.ClientSize=new Size((int)Math.Min(1210*scale,bounds.Width*.89),(int)Math.Min(826*scale,bounds.Height*.86));
   w.MinimumSize=new Size((int)Math.Min(bounds.Width*.8,760*scale),(int)Math.Min(bounds.Height*.76,575*scale));
   var v=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=w.BackColor,AllowExternalDrop=false};view=v;w.Controls.Add(v);
   w.FormClosed+=(s,e)=>{ready=false;form=null;view=null;if(!quitting&&!smoke&&tray!=null)tray.Text="拾光画廊 · 双击打开";};
   w.Resize+=(s,e)=>{if(ready&&v.CoreWebView2!=null)v.CoreWebView2.PostWebMessageAsJson(json.Serialize(new{visibility=w.WindowState!=FormWindowState.Minimized}));};
   if(smoke){w.Opacity=0;w.ShowInTaskbar=false;}
   w.Show();
   try{
     var env=await CoreWebView2Environment.CreateAsync(null,smoke?Path.Combine(root,".smoke","WebView"):profile);
     if(w.IsDisposed)return;
     await v.EnsureCoreWebView2Async(env);if(w.IsDisposed)return;
     var c=v.CoreWebView2;
     WebPolicy.Local(c,web,false);
     c.WebMessageReceived+=async(s,e)=>{
       if(e.Source!=WebPolicy.Page(false))return;
       try{
         var m=json.Deserialize<Map>(e.WebMessageAsJson);string cmd=Str(m,"cmd");
         if(cmd=="ready"){ready=true;Send("");return;}
         if(smoke) {
           if(cmd=="rendered"&&!busy){
             busy=true;
             await Task.Delay(1200);
             using(var stream=File.Create(snapshot))
               await c.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
             result=0;busy=false;Quit();
           }
           return;
         }
         if(cmd=="rendered")return;
         await Command(m);
       }catch{if(smoke){busy=false;Quit();}else Send("操作未完成，请重试。");}
     };
     c.Navigate(WebPolicy.Page(false));
   }catch(Exception e){
     if(!w.IsDisposed&&!smoke){
       MessageBox.Show("画廊需要 Microsoft Edge WebView2 运行时。请检查运行时和解压目录。\n"+e.Message,"拾光画廊");
       w.Close();
     }
     if(smoke||(!Linked()&&!busy))Quit();
   }
 }
 void Send(string note){
   if(!ready||view==null||view.IsDisposed||view.CoreWebView2==null)return;
   Plan plan=Plan.Get(op,works,DateTime.Now);
   var obj=new{op=op,connection=Connection(),legacy=!smoke&&Legacy(),
       displayed=canvas==null?"":canvas.LastShown.ToString(),sawCodex=canvas!=null&&canvas.SawCodex,
       sawSkydive=canvas!=null&&canvas.SawSkydive,dotRequested=dotRequested,dotForeground=dotForeground,
       dotResponsive=dotResponsive,plan=plan,startup=!smoke&&Startup(),error=lastError,busy=busy,note=note};
   view.CoreWebView2.PostWebMessageAsJson(json.Serialize(obj));
 }
 void StopCanvas(){
   var old=canvas;canvas=null;op.linked=false;
   dotRequested=dotForeground=dotResponsive=false;
   if(old!=null)old.Dispose();
 }
 async Task<string> Activate(Surface choice){
   if(choice==Surface.Codex){
     if(!Target.Open(choice))throw new InvalidOperationException("Activation failed");
     return "已请求 Windows 打开 Codex。";
   }
   dotRequested=dotForeground=dotResponsive=false;
   // A warm Skydive task can accept an activation while leaving the
   // gallery in front. Ask Windows for its existing package host first.
   // Never manufacture a foreground change by sending input.
   bool warm=await Task.Run(()=>Target.SkydiveReady(registered));
   if(warm&&Target.ActivePackage(registered)==Surface.None&&Target.Open(Surface.Codex)){
     for(int i=0;i<25&&Target.ActivePackage(registered)==Surface.None;i++)await Task.Delay(100);
   }
   if(!Target.Open(Surface.Skydive))throw new InvalidOperationException("Activation failed");
   dotRequested=true;
   for(int i=0;i<40;i++){
     await Task.Delay(180);
     if(Target.ActivePackage(registered)!=Surface.None)dotForeground=true;
     if(i%4==0||(!dotResponsive&&dotForeground))
        dotResponsive=await Task.Run(()=>Target.SkydiveReady(registered));
     if(i>=4&&dotResponsive&&dotForeground)
        return "已调用 Dot 入口，应用已到前台，Skydive 窗口有响应。";
   }
   return dotResponsive?"Skydive 有响应，尚未确认前台窗口。":"启动请求已发送，尚未确认 Skydive 窗口。";
 }
 void CanvasFailed(){
   if(quitting)return;
   StopCanvas();
   lastError="画层已安全关闭，可在画廊重新启用。";
   if(!busy)Send("");
 }
 async Task<bool> SetArt(string id,bool scheduled) {
   var art=works.Single(a=>a.id==id);
   if(!System.Text.RegularExpressions.Regex.IsMatch(id,"^[a-z0-9-]+$"))throw new Exception("Invalid ID");
   if(registered!=null&&(!scheduled||Linked())){
     try{
        if(!Linked()){
          dotRequested=dotForeground=dotResponsive=false;
          canvas=new Canvas(registered,CanvasFailed);
          await canvas.Initialize(profile,web);
        }
        await canvas.Paint(id,op);
        if(!Linked()||!canvas.PassThrough)throw new Exception("Canvas unavailable");
        op.linked=true;
     }catch{StopCanvas();throw;}
   }
   op.current=art.id;op.slot=Plan.Get(op,works,DateTime.Now).slot;
   Save();return true;
 }
 async Task Tick(){
   if(busy||smoke||DateTime.Now<retry)return;
   string previous=op.current;
   var plan=Plan.Get(op,works,DateTime.Now);
   op.linked=Linked();
   string status=Connection()+plan.next+op.linked+(canvas==null?"":canvas.LastShown.ToString());
   if(op.auto && plan.slot!=op.slot) {
     busy=true;
     try{await SetArt(plan.id,true);lastError="";}
     catch{lastError="自动切换暂未完成，将在五分钟后重试。";retry=DateTime.Now.AddMinutes(5);}
     finally{busy=false;}
   }
   if(ready&&(previous!=op.current||status!=lastStatus||lastError!="")){lastStatus=status;Send("");}
 }
 async Task Command(Map m){
    if(busy){Send("正在处理上一次操作。");return;}
    string cmd=Str(m,"cmd"),id=Str(m,"id"),note="";
    if(cmd=="source"){
       var a=works.Single(x=>x.id==id);
       if(SourceAllowed(a.source))Process.Start(new ProcessStartInfo(new Uri(a.source).AbsoluteUri){UseShellExecute=true});return;
    }
    if(cmd=="quit"){Quit();return;}
    if(cmd=="ready"||cmd=="rendered")return;
    busy=true;lastError="";Send("");
    string backup=json.Serialize(op);
    try{
      if(cmd=="restore"){
        StopCanvas();Save();note="画层已关闭。";
      } else if(cmd=="skydive"||cmd=="codex"){
        note=await Activate(cmd=="codex"?Surface.Codex:Surface.Skydive);
      } else
      if(cmd=="apply"||cmd=="next"){
        if(cmd=="next"){
         var list=works.Where(p=>op.artist=="全部"||p.artist==op.artist).ToArray();
         id=list[(Array.FindIndex(list,a=>a.id==op.current)+1)%list.Length].id;
        }
        bool localOnly=m.ContainsKey("localOnly")&&Convert.ToBoolean(m["localOnly"]);
        if(localOnly&&op.linked)throw new Exception("Restore before local preview");
        if(await SetArt(id,cmd=="next"||localOnly))
          note=op.linked?"画层已开启，切回 Codex 即可查看。":"已设为本地预览";
      } else if(cmd=="levels"){
        op.strength=Convert.ToInt32(m["strength"]);op.transparency=Convert.ToInt32(m["transparency"]);
        op.left=Convert.ToInt32(m["left"]);op.right=Convert.ToInt32(m["right"]);
        op.reading=Convert.ToInt32(m["reading"]);op.input=Convert.ToInt32(m["input"]);
        op.effects=Convert.ToInt32(m["effects"]);op.blur=Convert.ToInt32(m["blur"]);
        if(!op.Valid())throw new Exception("Invalid value");
        if(op.linked&&op.current!="")await SetArt(op.current,true);else Save();
        note="已保存分区设置";
      } else if(cmd=="settings"){
        bool previous=op.auto;
        op.tone=Str(m,"tone");op.layout=Str(m,"layout");
        op.adaptive=Convert.ToBoolean(m["adaptive"]);
        bool schedule=(op.twice!=Convert.ToBoolean(m["twice"])||op.artist!=Str(m,"artist")||op.sunrise!=Convert.ToInt32(m["sunrise"])||op.sunset!=Convert.ToInt32(m["sunset"]));
        op.auto=Convert.ToBoolean(m["auto"]);op.twice=Convert.ToBoolean(m["twice"]);
        op.artist=Str(m,"artist");op.sunrise=Convert.ToInt32(m["sunrise"]);op.sunset=Convert.ToInt32(m["sunset"]);op.motion=Convert.ToBoolean(m["motion"]);
        if(!op.Valid())throw new Exception("Invalid settings");
        if(op.auto&&(!previous||schedule))await SetArt(Plan.Get(op,works,DateTime.Now).id,true);
        else if(op.linked&&op.current!="")await SetArt(op.current,true);
        else Save();
        StartWithLogin(Convert.ToBoolean(m["startup"]));note="画廊设置已保存";
      }
    }catch{
      bool activation=cmd=="skydive"||cmd=="codex";
      if(!activation)StopCanvas();
      op=json.Deserialize<Options>(backup);op.linked=Linked();
      lastError=activation?"Windows 未能启动该应用，请检查商店版是否支持此入口。":"操作未完成，画层已关闭。请检查 WebView2 和画廊文件。";
    }finally{busy=false;Send(note);}
 }
}
static class ScreenUtil {
 public static float DeviceDpiCompat(this Form w){using(Graphics g=Graphics.FromHwnd(IntPtr.Zero))return g.DpiX;}
}
