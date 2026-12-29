using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

// No titles, documents, accessibility trees or captured frames are needed.
internal enum Surface { None, Codex, Skydive }
internal static class Target {
    internal const string Family="OpenAI.Codex_2p2nqsd0c76g0";
    const int More=122,NoPackage=15700;
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode,ExactSpelling=true)]
    static extern int GetPackagesByPackageFamily(string family,ref uint count,IntPtr names,ref uint chars,IntPtr data);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode,ExactSpelling=true)]
    static extern int GetPackagePathByFullName(string fullName,ref uint chars,StringBuilder path);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode,ExactSpelling=true)]
    static extern int GetPackageFamilyName(IntPtr process,ref uint count,StringBuilder name);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode,ExactSpelling=true)]
    static extern int GetApplicationUserModelId(IntPtr process,ref uint count,StringBuilder id);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode,SetLastError=true)]
    static extern bool QueryFullProcessImageName(IntPtr process,int flags,StringBuilder path,ref int count);
    [DllImport("kernel32.dll",SetLastError=true)]
    static extern IntPtr OpenProcess(uint access,bool inherit,uint id);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    [DllImport("user32.dll")] internal static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window,out uint pid);
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr hwnd,out Area rect);
    [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr hwnd,ref Point pt);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool IsHungAppWindow(IntPtr hwnd);
    [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point point);
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr hwnd,int flag);
    [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr hwnd,int flag);
    [DllImport("user32.dll")] internal static extern uint GetDpiForWindow(IntPtr hwnd);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr hwnd,int key,out int value,int size);
    [StructLayout(LayoutKind.Sequential)] struct Area { public int Left,Top,Right,Bottom; }
    public static string Registration(){
        uint n=0,chars=0;
        if(GetPackagesByPackageFamily(Family,ref n,IntPtr.Zero,ref chars,IntPtr.Zero)!=More||
            n==0||n>64||chars>65536)return null;
        var pointers=Marshal.AllocHGlobal((int)n*IntPtr.Size);
        var data=Marshal.AllocHGlobal((int)chars*2);
        try{
            if(GetPackagesByPackageFamily(Family,ref n,pointers,ref chars,data)!=0)return null;
            for(int i=0;i<n;i++){
                var name=Marshal.PtrToStringUni(Marshal.ReadIntPtr(pointers,i*IntPtr.Size));
                uint len=2048;var p=new StringBuilder((int)len);
                if(GetPackagePathByFullName(name,ref len,p)!=0)continue;
                var exe=Path.Combine(p.ToString(),@"app\ChatGPT.exe");
                if(File.Exists(exe))return exe;
            }
        }finally{Marshal.FreeHGlobal(data);Marshal.FreeHGlobal(pointers);}
        return null;
    }
    public static uint Owner(IntPtr h){
        uint n;return h!=IntPtr.Zero && GetWindowThreadProcessId(h,out n)!=0?n:0;
    }
    public static Surface Identify(IntPtr hwnd,string registered){
        uint pid=Owner(hwnd);
        if(pid==0||String.IsNullOrEmpty(registered))return Surface.None;
        var handle=OpenProcess(0x1000,false,pid); // PROCESS_QUERY_LIMITED_INFORMATION
        if(handle==IntPtr.Zero)return Surface.None;
        try{
            uint length=256;
            var family=new StringBuilder((int)length);
            int code=GetPackageFamilyName(handle,ref length,family);
            bool packaged=code==0&&family.ToString().Equals(Family,StringComparison.Ordinal);
            if(!packaged && code!=NoPackage)return Surface.None;
            int count=2048;var path=new StringBuilder(count);
            if(!QueryFullProcessImageName(handle,0,path,ref count))return Surface.None;
            if(String.Equals(path.ToString(),registered,StringComparison.OrdinalIgnoreCase))return Surface.Codex;
            if(packaged&&String.Equals(Path.GetFileName(path.ToString()),"Skydive.exe",StringComparison.OrdinalIgnoreCase))return Surface.Skydive;
            return Surface.None;
        }finally{CloseHandle(handle);}
    }
    public static bool PackagedWindow(IntPtr h,Surface surface){
        uint pid=Owner(h);
        if(pid==0||!IsWindowVisible(h)||IsHungAppWindow(h))return false;
        var process=OpenProcess(0x1000,false,pid);
        if(process==IntPtr.Zero)return false;
        try{
            uint size=512;
            var model=new StringBuilder((int)size);
            return GetApplicationUserModelId(process,ref size,model)==0&&
                model.ToString()==Family+(surface==Surface.Skydive?"!Skydive":"!App");
        }finally{CloseHandle(process);}
    }
    // Skydive can be a compact task window hosted alongside a full-size
    // package window. A responding task is not proof of a paintable surface.
    public static bool SkydiveReady(string registered){
        bool found=false;
        foreach(var p in Process.GetProcessesByName("Skydive"))using(p){
            try{
                IntPtr h=p.MainWindowHandle;
                if(h!=IntPtr.Zero&&PackagedWindow(h,Surface.Skydive)&&
                   Identify(h,registered)==Surface.Skydive&&!Frame(h,Surface.Skydive).IsEmpty&&p.Responding)found=true;
            }catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
        }
        return found;
    }
    public static Surface ActivePackage(string registered){
        var h=GetForegroundWindow();
        var kind=Identify(h,registered);
        return kind!=Surface.None&&PackagedWindow(h,kind)&&!Frame(h,kind).IsEmpty&&h==GetForegroundWindow()
            ?kind:Surface.None;
    }
    public static Rectangle Frame(IntPtr h,Surface surface=Surface.Codex){
        Area area;var origin=Point.Empty;int cloaked;
        if(h==IntPtr.Zero||!IsWindowVisible(h)||IsIconic(h)||!IsWindowEnabled(h)||
           DwmGetWindowAttribute(h,14,out cloaked,4)!=0||cloaked!=0||
           !GetClientRect(h,out area)||!ClientToScreen(h,ref origin))return Rectangle.Empty;
        double dpi=Math.Max(96,GetDpiForWindow(h))/96d;
        int minHeight=surface==Surface.Skydive?180:280;
        if(area.Right<360*dpi||area.Bottom<minHeight*dpi||area.Right>16384||area.Bottom>16384)return Rectangle.Empty;
        return new Rectangle(origin,new Size(area.Right,area.Bottom));
    }
    public static bool Presented(IntPtr h,IntPtr overlay,Rectangle rect){
        if(GetForegroundWindow()!=h||!IsWindowVisible(overlay)||rect.IsEmpty)return false;
        var middle=new Point(rect.Left+rect.Width/2,rect.Top+rect.Height/2);
        // A hit test, not a click. No keystrokes, screenshots or page data.
        if(GetAncestor(WindowFromPoint(middle),2)!=h)return false;
        var next=GetWindow(overlay,2);
        for(int i=0;i<24&&next!=IntPtr.Zero;i++,next=GetWindow(next,2))
            if(next==h)return true;
        return false;
    }

    // Adapted from Codex Dynamic Skin 1.13.0, common-windows.ps1 (MIT).
    // Windows owns activation. Only two fixed package entries and no arguments.
    [ComImport,Guid("2e941141-7f97-4756-ba1d-9decde894a3d"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IActivation {
        [PreserveSig] int ActivateApplication([MarshalAs(UnmanagedType.LPWStr)]string id,
            [MarshalAs(UnmanagedType.LPWStr)]string args,uint options,out uint pid);
    }
    [ComImport,Guid("45ba127d-10a8-46ea-8ab7-56ea9078943c")] class Activation{}
    public static bool Open(Surface choice){
        if(choice!=Surface.Codex&&choice!=Surface.Skydive)return false;
        if(Registration()==null)return false;
        var manager=(IActivation)new Activation();
        try{
            uint pid;
            int hr=manager.ActivateApplication(Family+(choice==Surface.Codex?"!App":"!Skydive"),"",0,out pid);
            return hr>=0&&pid!=0;
        }finally{Marshal.ReleaseComObject(manager);}
    }
}
