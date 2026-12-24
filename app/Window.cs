using System;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;
class Octopus {
 [STAThread] static void Main(string[] args){
 string home=AppDomain.CurrentDomain.BaseDirectory;
 try {
 if(args.Length>0){
 Console.OutputEncoding=new System.Text.UTF8Encoding(false);
 if(args[0]=="--file"){using(var d=new OpenFileDialog()){if(d.ShowDialog()==DialogResult.OK) Console.Write(d.FileName);}}
 else if(args[0]=="--folder"){using(var d=new FolderBrowserDialog()){if(d.ShowDialog()==DialogResult.OK) Console.Write(d.SelectedPath);}}
 return;
 }
 var s=new ProcessStartInfo(Path.Combine(home,@"Runtime\OctopusCore.exe"));
 s.WorkingDirectory=home;s.UseShellExecute=false;s.CreateNoWindow=true;
 using(var proc=Process.Start(s)){if(proc.WaitForExit(2600)&&proc.ExitCode!=0)throw new Exception("启动未完成。请检查 Build\\startup.log。");}
 } catch(Exception e){MessageBox.Show(e.Message,"科研八爪鱼");}
 }
}