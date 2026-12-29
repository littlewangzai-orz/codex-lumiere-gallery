// Compiled only for tests. This captures the gallery's own isolated, hidden
// WebView. No desktop capture, app activation or user profile is involved.
using System;
using System.IO;
using System.Drawing;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;

internal sealed partial class Canvas {
    public void TestSize(int width,int height,bool compact){
        controller.ShouldDetectMonitorScaleChanges=false;
        controller.RasterizationScale=1;
        layer.SizeTo(new Size(width,height));controller.IsVisible=true;
        kind=compact?Surface.Skydive:Surface.Codex;
        Pause(false,true);
    }
    public async Task<Bitmap> TestImage(){
        using(var stream=new MemoryStream()){
            await controller.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
            stream.Position=0;
            using(var src=new Bitmap(stream))return new Bitmap(src);
        }
    }
}
internal class CanvasTests {
    static void Check(bool condition,string name){
        if(!condition)throw new InvalidDataException(name);
    }
    static void AssertMasks(Bitmap b,string name,bool slim) {
        int w=b.Width,h=b.Height;
        var middle=b.GetPixel(w/2,h/2);
        var footer=b.GetPixel(w/2,h-18);
        int max=0;int wings=0;
        for(int x=0;x<w;x+=9)for(int y=0;y<h;y+=12){
            int a=b.GetPixel(x,y).A;max=Math.Max(max,a);
            if(a>55)wings++;
        }
        Console.WriteLine("{0}  mid={1} input={2} peak={3} wing={4}",name,middle.A,footer.A,max,wings);
        Check(middle.A<=12&&footer.A<=12&&max<=120&&max>=25,name+" safe mask");
        if(!slim)Check(wings>100&&max>65,name+" artwork visible");
    }
    static async Task Suite(string root){
        string web=Path.Combine(root,"web");
        var art=new JavaScriptSerializer().Deserialize<Painting[]>(File.ReadAllText(Path.Combine(web,"catalog.json")));
        Check(art.Length==16,"expected 16 artworks");
        string origin="https://"+WebPolicy.Host;
        foreach(string uri in new[]{"https://example.net/file.jpg",origin+":8888/canvas.js",
            origin+"/a.exe","file:///not-local.html",origin+"/other/image.jpg",
            origin+"/index.html?query=1",origin+".attacker.test/canvas.js","https://lumiere.example/index.html"})
            Check(!WebPolicy.Allowed(uri,"GET"),"unexpected resource");
        Check(!WebPolicy.Allowed(WebPolicy.Page(true),"POST"),"unexpected method");
        Check(WebPolicy.Allowed(WebPolicy.Page(false),"GET"),"missing gallery");
        Check(!new Options{layout="untrusted"}.Valid()&&!new Options{effects=101}.Valid()&&
              !new Options{anchor="bad-date"}.Valid(),"invalid settings");
        bool failed=false;
        var path=Path.Combine(root,".test-profile");
        using(var engine=new Canvas(null,()=>failed=true)){
            await engine.Initialize(path,web);
            Check(engine.PassThrough&&!engine.Visible,"unexpected window state");
            var opt=Options.Balanced();opt.motion=false;
            engine.TestSize(1600,900,false);
            foreach(string tone in new[]{"light","dark"}){
                opt.tone=tone;
                foreach(var work in art){
                    await engine.Paint(work.id,opt);
                    await Task.Delay(130);
                    using(var b=await engine.TestImage()){
                        string label=tone+"-"+work.id;
                        if(work.id=="almond"||work.id=="venice"||work.id=="mucha-evening")
                            b.Save(Path.Combine(root,label+".png"),System.Drawing.Imaging.ImageFormat.Png);
                        AssertMasks(b,label,false);
                    }
                }
            }
            opt.motion=true;
            foreach(var work in art)await engine.Paint(work.id,opt);
            await engine.Paint("starry-night",opt);await Task.Delay(550);
            using(var a=await engine.TestImage()){
                await Task.Delay(900);
                using(var b=await engine.TestImage()){
                    int changed=0;
                    for(int x=0;x<a.Width;x+=3)for(int y=0;y<a.Height;y+=3)
                        if(a.GetPixel(x,y)!=b.GetPixel(x,y))changed++;
                    Console.WriteLine("Motion delta: "+changed);
                    if(SystemInformation.IsMenuAnimationEnabled)Check(changed>10,"no animation detected");
                }
            }
            engine.TestSize(760,700,true);
            opt.motion=false;
            await engine.Paint("venice",opt);await Task.Delay(320);
            using(var compact=await engine.TestImage())AssertMasks(compact,"compact",true);
            engine.TestSize(960,240,true);
            await engine.Paint("mucha-day",opt);await Task.Delay(280);
            using(var compact=await engine.TestImage())AssertMasks(compact,"compact-task",true);
            engine.TestSize(1920,1032,false);
            foreach(var layout in new[]{"center","left","both"}){
                opt.layout=layout;
                await engine.Paint("venice",opt);await Task.Delay(280);
                using(var large=await engine.TestImage())AssertMasks(large,layout,true);
            }
            engine.TestSize(1450,800,false);
            opt.strength=0;
            await engine.Paint("venice",opt);await Task.Delay(250);
            using(var zero=await engine.TestImage()){
                for(int x=0;x<zero.Width;x+=8)for(int y=0;y<zero.Height;y+=8)
                    Check(zero.GetPixel(x,y).A==0,"zero mask");
            }
            Console.WriteLine("Zero mask passed");
            opt=Options.Balanced();opt.motion=false;
            opt.reading=opt.input=opt.left=opt.right=opt.strength=100;
            await engine.Paint("starry-night",opt);await Task.Delay(300);
            using(var b=await engine.TestImage()){
                for(int x=0;x<b.Width;x+=8)for(int y=0;y<b.Height;y+=8){
                    int a=b.GetPixel(x,y).A;
                    Check(a<=119,"alpha limit");
                    if(x==720)Check(a<=55,"text limit");
                }
            }
            Console.WriteLine("Maximum settings passed");
            Check(!failed&&!engine.Visible&&engine.PassThrough,"test canvas escaped isolation");
        }
        using(var again=new Canvas(null,()=>failed=true)){
            Console.WriteLine("Reopening without a visible window");
            await again.Initialize(path,web);
            await again.Paint("almond",Options.Balanced());
            Check(again.PassThrough&&!again.Visible&&!failed,"reopen failed");
        }
        Console.WriteLine("Canvas tests passed");
    }
    [STAThread] public static int Main(){
        int result=1;
        Application.EnableVisualStyles();
        var start=new Timer{Interval=30};
        start.Tick+=async(s,e)=>{
            start.Stop();
            try{await Suite(AppDomain.CurrentDomain.BaseDirectory);result=0;}
            catch(Exception ex){Console.WriteLine(ex);}
            finally{Application.ExitThread();}
        };
        start.Start();Application.Run();return result;
    }
}
