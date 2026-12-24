using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Text;
using System.Collections.Generic;
using System.Windows.Forms;
class Install {
 static string[] Allowed={"app","Runtime","Docs","科研八爪鱼.exe","README.md","NOTICE.txt"};
 static void Move(string src,string dest){
  if(Directory.Exists(src)) Directory.Move(src,dest); else File.Move(src,dest);
 }
 [STAThread] static int Main(string[] args){
  var work=new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
  if(args.Length!=2 || work.Parent.Name!="Updates" || work.Parent.Parent.Name!="Build")return 2;
  var root=work.Parent.Parent.Parent.FullName;
  var log=Path.Combine(work.FullName,"install.log");
  var pending=Path.Combine(work.FullName,"new");
  var previous=Path.Combine(work.FullName,"previous");
  var installed=new List<string>();var saved=new List<string>();
  bool test=args[0]=="test";
  try{
   if(!test){
    try{var parent=Process.GetProcessById(Int32.Parse(args[0]));if(!parent.WaitForExit(45000))throw new IOException("请退出科研八爪鱼后重试");}catch(ArgumentException){}
   }
   if(Directory.Exists(pending)||Directory.Exists(previous))throw new IOException("安装暂存目录已使用");
   Directory.CreateDirectory(pending);Directory.CreateDirectory(previous);
   using(var raw=File.OpenRead(Path.Combine(work.FullName,"update.zip"))){
    using(var sha=SHA256.Create()){
     if(BitConverter.ToString(sha.ComputeHash(raw)).Replace("-","").ToLowerInvariant()!=args[1])throw new IOException("摘要不一致");
    }
    raw.Position=0;
    using(var zip=new ZipArchive(raw,ZipArchiveMode.Read)){
     foreach(var item in zip.Entries){
      var segments=item.FullName.Split('/');
      if(!Allowed.Contains(segments[0]) || segments.Any(x=>x=="."||x==".."||x.Contains(":")||x.Contains("\\")))throw new IOException("不是程序文件");
      if(item.Name=="")continue;
      string file=Path.GetFullPath(Path.Combine(pending,item.FullName));
      if(!file.StartsWith(pending+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new IOException("非法路径");
      Directory.CreateDirectory(Path.GetDirectoryName(file));item.ExtractToFile(file);
     }
    }
   }
   foreach(var part in Allowed){
    var src=Path.Combine(pending,part);var dest=Path.Combine(root,part);
    if(!File.Exists(src)&&!Directory.Exists(src))throw new IOException("安装包不完整");
    if(File.Exists(dest)||Directory.Exists(dest)){Move(dest,Path.Combine(previous,part));saved.Add(part);}
    Move(src,dest);installed.Add(part);
   }
   var check=new ProcessStartInfo(Path.Combine(root,@"Runtime\OctopusCore.exe"),"--verify");
   check.UseShellExecute=false;check.CreateNoWindow=true;
   using(var v=Process.Start(check)){if(!v.WaitForExit(30000)||v.ExitCode!=0)throw new IOException("启动检查未通过");}
   File.WriteAllText(log,"OK");if(!test)Process.Start(Path.Combine(root,"科研八爪鱼.exe"));return 0;
  }catch(Exception ex){
   try{
    installed.Reverse();saved.Reverse();
    foreach(var part in installed)Move(Path.Combine(root,part),Path.Combine(pending,part));
    foreach(var part in saved)Move(Path.Combine(previous,part),Path.Combine(root,part));
   }catch(Exception problem){File.WriteAllText(log,problem.ToString());if(!test)MessageBox.Show("请查看 "+log);return 3;}
   File.WriteAllText(log,ex.ToString());
   if(!test)MessageBox.Show("升级未生效，原文件已保留。"+ex.Message,"科研八爪鱼");return 1;
  }
 }
}