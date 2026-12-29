using System;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;

internal static class Bundle {
    // Detect damaged, substituted or half-updated resources before any page
    // loads. Signature / archive verification remains a separate trust step.
    public static bool Valid(string root){
        var asm=Assembly.GetExecutingAssembly();
        using(var list=asm.GetManifestResourceStream("Lumiere.Assets"))
        using(var input=new StreamReader(list,Encoding.ASCII))
        using(var hash=SHA256.Create()){
            string line;int n=0;
            while((line=input.ReadLine())!=null){
                if(line.Length<67||line[64]!=' ')return false;
                string path=Path.Combine(root,line.Substring(65));
                if(!File.Exists(path))return false;
                using(var stream=File.OpenRead(path)){
                    if(BitConverter.ToString(hash.ComputeHash(stream)).Replace("-","")!=line.Substring(0,64))return false;
                }
                n++;
            }
            return n>=28;
        }
    }
}
