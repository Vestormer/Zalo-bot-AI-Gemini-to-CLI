using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Text;
using System.Windows.Forms;

[assembly: AssemblyTitle("Zalo bot AI  Gemini to CLI")]
[assembly: AssemblyProduct("Zalo bot AI  Gemini to CLI")]
[assembly: AssemblyDescription("Trình cài đặt Zalo bot AI Gemini to CLI cho Antigravity CLI Control")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Launcher
{
    const string Title = "Zalo bot AI  Gemini to CLI";

    static string Quote(string s)
    {
        if (s == null) return "\"\"";
        var sb = new StringBuilder("\"");
        int bs = 0;
        foreach (char c in s)
        {
            if (c == '\\') { bs++; continue; }
            if (c == '"') { sb.Append('\\', bs * 2 + 1).Append('"'); bs = 0; continue; }
            sb.Append('\\', bs).Append(c);
            bs = 0;
        }
        return sb.Append('\\', bs * 2).Append('"').ToString();
    }

    static int Error(string msg)
    {
        MessageBox.Show(msg, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
        return 1;
    }

    [STAThread]
    static int Main(string[] args)
    {
        string baseDir = AppDomain.CurrentDomain.BaseDirectory;
        try
        {
            if (args.Length == 0)
            {
                string guiPath = Path.Combine(baseDir, @"app\scripts\installerGui.ps1");
                if (!File.Exists(guiPath))
                    return Error("Không tìm thấy tệp giao diện cài đặt:\n" + guiPath);

                var psi = new ProcessStartInfo("powershell.exe")
                {
                    Arguments = "-NoProfile -WindowStyle Hidden -STA -ExecutionPolicy Bypass -File " + Quote(guiPath) + " -Mode install",
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    WorkingDirectory = baseDir
                };
                Process.Start(psi);
                return 0;
            }

            string scriptPath = Path.Combine(baseDir, @"app\scripts\install.mjs");
            if (!File.Exists(scriptPath))
                return Error("Không tìm thấy tệp kịch bản cài đặt:\n" + scriptPath);

            var cmdArgs = new StringBuilder(Quote(scriptPath));
            foreach (string a in args)
                cmdArgs.Append(' ').Append(Quote(a));

            var nodePsi = new ProcessStartInfo("node")
            {
                Arguments = cmdArgs.ToString(),
                UseShellExecute = false,
                CreateNoWindow = false,
                WorkingDirectory = baseDir
            };
            using (var p = Process.Start(nodePsi))
            {
                if (p == null)
                    return Error("Không thể khởi chạy tiến trình node.");
                p.WaitForExit();
                return p.ExitCode;
            }
        }
        catch (Exception ex)
        {
            return Error("Khởi chạy thất bại:\n" + ex.Message);
        }
    }
}
