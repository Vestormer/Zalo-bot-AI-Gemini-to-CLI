using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

[assembly: AssemblyTitle("Zalo Bot Screen Capture")]
[assembly: AssemblyProduct("Zalo bot AI Gemini to CLI")]
[assembly: AssemblyCompany("Vestormer")]
[assembly: AssemblyVersion("1.0.0.0")]

static class ZaloCapture
{
    [DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    static string Esc(string s)
    {
        if (string.IsNullOrEmpty(s)) return "";
        var sb = new StringBuilder(s.Length + 8);
        foreach (char c in s)
        {
            if (c == '\\') sb.Append("\\\\");
            else if (c == '"') sb.Append("\\\"");
            else if (c == '\r') sb.Append("\\r");
            else if (c == '\n') sb.Append("\\n");
            else if (c == '\t') sb.Append("\\t");
            else if (c < 32) sb.Append("\\u").Append(((int)c).ToString("x4"));
            else sb.Append(c);
        }
        return sb.ToString();
    }

    static void SaveJpeg(Bitmap bmp, ImageCodecInfo codec, string outPath, int quality)
    {
        using (var ep = new EncoderParameters(1))
        {
            ep.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, (long)quality);
            bmp.Save(outPath, codec, ep);
        }
    }

    static bool IsBlackFrame(Bitmap bmp)
    {
        int stepX = Math.Max(1, bmp.Width / 16);
        int stepY = Math.Max(1, bmp.Height / 16);
        for (int y = stepY / 2; y < bmp.Height; y += stepY)
        {
            for (int x = stepX / 2; x < bmp.Width; x += stepX)
            {
                Color px = bmp.GetPixel(x, y);
                if (px.R >= 8 || px.G >= 8 || px.B >= 8) return false;
            }
        }
        return true;
    }

    [STAThread]
    static int Main(string[] args)
    {
        try
        {
            SetProcessDPIAware();
            string outPath = args.Length > 0 && !string.IsNullOrWhiteSpace(args[0])
                ? args[0]
                : Path.Combine(Path.GetTempPath(), "zalobot-" + Guid.NewGuid().ToString("N") + ".jpg");
            int quality = 78;
            if (args.Length > 1) int.TryParse(args[1], out quality);
            if (quality < 30) quality = 30;
            if (quality > 95) quality = 95;

            Rectangle vs = SystemInformation.VirtualScreen;
            int screens = Screen.AllScreens.Length;
            if (vs.Width <= 0 || vs.Height <= 0) throw new InvalidOperationException("Invalid VirtualScreen dimensions");

            ImageCodecInfo codec = null;
            foreach (var c in ImageCodecInfo.GetImageEncoders())
            {
                if (string.Equals(c.MimeType, "image/jpeg", StringComparison.OrdinalIgnoreCase)) { codec = c; break; }
            }
            if (codec == null) throw new InvalidOperationException("JPEG encoder not found");

            bool looksBlack;
            long bytes;
            using (var bmp = new Bitmap(vs.Width, vs.Height, PixelFormat.Format24bppRgb))
            {
                using (var gfx = Graphics.FromImage(bmp))
                    gfx.CopyFromScreen(vs.X, vs.Y, 0, 0, bmp.Size, CopyPixelOperation.SourceCopy);
                looksBlack = IsBlackFrame(bmp);
                SaveJpeg(bmp, codec, outPath, quality);
                bytes = new FileInfo(outPath).Length;
                if (bytes > 9500000)
                {
                    SaveJpeg(bmp, codec, outPath, 55);
                    bytes = new FileInfo(outPath).Length;
                }
            }

            Console.Out.WriteLine(
                "{\"ok\":true,\"path\":\"" + Esc(outPath) +
                "\",\"width\":" + vs.Width +
                ",\"height\":" + vs.Height +
                ",\"screens\":" + screens +
                ",\"bytes\":" + bytes +
                ",\"looksBlack\":" + (looksBlack ? "true" : "false") + "}"
            );
            return 0;
        }
        catch (Exception ex)
        {
            Console.Out.WriteLine("{\"ok\":false,\"error\":\"" + Esc(ex.Message) + "\"}");
            return 1;
        }
    }
}
