// Only the visual tree of this application's own WebView ever enters this window.
using System;
using System.ComponentModel;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

[ComImport, Guid("c37ea93a-e7aa-450d-b16f-9746cb0407f3"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
internal interface ILmDevice {
    void Commit();
    void WaitForCommitCompletion();
    void GetFrameStatistics(IntPtr stats);
    void CreateTargetForHwnd(IntPtr hwnd, [MarshalAs(UnmanagedType.Bool)] bool topmost, out ILmTarget target);
    void CreateVisual(out ILmVisual visual);
}
[ComImport, Guid("eacdd04c-117e-4e17-88f4-d1b12b0e3d89"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
internal interface ILmTarget { void SetRoot(ILmVisual visual); }
[ComImport, Guid("4d93059d-097b-4651-9a60-f0f25116e2f3"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
internal interface ILmVisual {}

internal sealed class Composition : NativeWindow, IDisposable {
    [DllImport("dcomp.dll", PreserveSig=false)]
    static extern void DCompositionCreateDevice(IntPtr dxgi, ref Guid iid, out ILmDevice device);
    [DllImport("user32.dll",SetLastError=true)]
    static extern bool SetLayeredWindowAttributes(IntPtr h,uint key,byte alpha,uint flags);
    [DllImport("user32.dll",SetLastError=true)]
    static extern bool SetWindowPos(IntPtr h,IntPtr insertAfter,int x,int y,int w,int ht,uint flags);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h,int what);
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h,int key);
    [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h,int cmd);
    const int Transparent=0x20,ToolWindow=0x80,Layered=0x80000,NoActivate=0x08000000;
    // Without NOREDIRECTIONBITMAP a redirected black client surface sits
    // under the WebView. Transparent pixels would then cover the editor.
    const int NoRedirectionBitmap=0x00200000;
    const int Styles=Transparent|ToolWindow|Layered|NoActivate|NoRedirectionBitmap;
    ILmDevice device;
    ILmTarget target;
    ILmVisual visual;
    CoreWebView2CompositionController view;
    public bool Visible {get;private set;}
    public bool PassThrough {get{return Handle!=IntPtr.Zero && (GetWindowLong(Handle,-20)&Styles)==Styles;}}
    public Composition(){
        var cp=new CreateParams{Caption="Lumiere Gallery · Canvas",Width=2,Height=2,
            Style=unchecked((int)0x80000000),ExStyle=Styles};
        try{
            CreateHandle(cp);
            if(!PassThrough || !SetLayeredWindowAttributes(Handle,0,255,2))throw new Win32Exception();
            var id=typeof(ILmDevice).GUID;
            DCompositionCreateDevice(IntPtr.Zero,ref id,out device);
            device.CreateTargetForHwnd(Handle,true,out target);
            device.CreateVisual(out visual);
            target.SetRoot(visual);
            device.Commit();
        }catch{ Dispose();throw; }
    }
    public void Attach(CoreWebView2CompositionController controller){
        view=controller;
        view.DefaultBackgroundColor=Color.Transparent;
        view.AllowExternalDrop=false;
        view.RootVisualTarget=visual;
        device.Commit();
    }
    public void SizeTo(Size pixels) {
        if(view.Bounds.Size!=pixels)view.Bounds=new Rectangle(Point.Empty,pixels);
    }
    public void Place(Rectangle bounds,IntPtr under){
        if(!PassThrough||view==null||under==IntPtr.Zero||bounds.IsEmpty){Hide();return;}
        SizeTo(bounds.Size);
        // No TOPMOST. The canvas stays immediately above the chosen window in
        // the normal Z order. It cannot activate or accept mouse/keyboard input.
        IntPtr previous=GetWindow(under,3);
        if(previous==Handle)previous=GetWindow(Handle,3);
        if(!SetWindowPos(Handle,previous,bounds.X,bounds.Y,bounds.Width,bounds.Height,
            0x0010|0x0040|0x0200))throw new Win32Exception();
        view.NotifyParentWindowPositionChanged();
        view.IsVisible=true;
        device.Commit();Visible=true;
    }
    public void Hide(bool keepDecoding=false){
        if(Handle!=IntPtr.Zero)ShowWindow(Handle,0);
        Visible=false;
        if(view!=null&&!keepDecoding)view.IsVisible=false;
    }
    protected override void WndProc(ref Message m){
        if(m.Msg==0x84){m.Result=new IntPtr(-1);return;}
        if(m.Msg==0x21){m.Result=new IntPtr(3);return;}
        if(m.Msg==0x14){m.Result=new IntPtr(1);return;}
        base.WndProc(ref m);
    }
    public void Dispose(){
        if(Handle!=IntPtr.Zero)ShowWindow(Handle,0);
        Visible=false;
        if(view!=null){
            try{view.RootVisualTarget=null;}catch{}
            try{view.Close();}catch{}
            view=null;
        }
        try{if(target!=null)target.SetRoot(null);if(device!=null)device.Commit();}catch{}
        if(visual!=null){Marshal.ReleaseComObject(visual);visual=null;}
        if(target!=null){Marshal.ReleaseComObject(target);target=null;}
        if(device!=null){Marshal.ReleaseComObject(device);device=null;}
        if(Handle!=IntPtr.Zero)DestroyHandle();
    }
}
