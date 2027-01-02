// Load this source file after OverlayPlugin in ACT's Plugins tab.
// Only the sending MiniParse overlay can change its own two window flags.
// The host API is resolved at runtime so ACT can compile this without extra refs.
using System;
using System.Reflection;
using System.Windows.Forms;
using Advanced_Combat_Tracker;

public sealed class AetherglassControls : IActPluginV1
{
    private Button launchOption;
    private DateTime nextLaunch = DateTime.MinValue;
    private string approvedFolder;
    private static string Preference {
        get { return System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Aetherglass", "desktop-v151-folder.txt"); }
    }

    private static bool ValidFolder(string folder)
    {
        if (String.IsNullOrEmpty(folder) || !System.IO.Path.IsPathRooted(folder) ||
            new Uri(folder).IsUnc || System.IO.Path.GetFullPath(folder) != folder) return false;
        foreach (string file in new string[]{"AetherglassHelper.exe"}) {
            string path = System.IO.Path.Combine(folder,file);
            if (!System.IO.File.Exists(path) || (System.IO.File.GetAttributes(path) & System.IO.FileAttributes.ReparsePoint) != 0) return false;
        }
        return true;
    }

    private void SetupLaunch(TabPage page)
    {
        launchOption = new Button { AutoSize=true, Top=45, Text="Enable auto-launch" };
        page.Controls.Add(launchOption);
#if !AG_HARNESS
        try {
            if (System.IO.File.Exists(Preference)) {
                string folder = System.IO.File.ReadAllText(Preference);
                if (ValidFolder(folder)) approvedFolder = folder;
            }
        } catch (Exception) {}
        if (approvedFolder != null) launchOption.Text = "Disable auto-launch";
        launchOption.Click += delegate {
            try {
                if (approvedFolder != null) {
                    System.IO.File.Delete(Preference);
                    approvedFolder = null;
                    launchOption.Text = "Enable auto-launch";
                    status.Text = "Helper auto-launch disabled.";
                    return;
                }
                using (OpenFileDialog dialog = new OpenFileDialog()) {
                    dialog.Title = "Choose AetherglassHelper.exe from your trusted Aetherglass installation";
                    dialog.Filter = "Aetherglass launcher|AetherglassHelper.exe";
                    dialog.RestoreDirectory = true;
                    if (dialog.ShowDialog() != DialogResult.OK) return;
                    string folder = System.IO.Path.GetDirectoryName(dialog.FileName);
                    if (!String.Equals(System.IO.Path.GetFileName(dialog.FileName),"AetherglassHelper.exe",StringComparison.OrdinalIgnoreCase) ||
                        !ValidFolder(folder)) throw new InvalidOperationException();
                    if (MessageBox.Show("Allow ACT to start this helper when the official hosted or localhost meter loads? Only approve a trusted folder.\n\n" + dialog.FileName,
                        "Aetherglass", MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) != DialogResult.Yes) return;
                    System.IO.Directory.CreateDirectory(System.IO.Path.GetDirectoryName(Preference));
                    System.IO.File.WriteAllText(Preference,folder);
                    approvedFolder = folder;
                    launchOption.Text = "Disable auto-launch";
                    status.Text = "Enabled. Reload the meter to use auto-launch.";
                }
            } catch (Exception) { status.Text = "Could not save auto-launch. Check the installation folder."; }
        };
#endif
    }

#if AG_HARNESS
    public bool TestListening;
    public int TestStarts;
    public void TestApprove() { approvedFolder = "simulated"; }
#endif
    private void MeterLoaded(object meter)
    {
        string result = "off";
        if (approvedFolder != null) {
            result = "enabled";
            try {
                if (DateTime.UtcNow >= nextLaunch) {
#if AG_HARNESS
                    bool running = TestListening;
#else
                    bool running = false;
                    foreach (System.Net.IPEndPoint endpoint in System.Net.NetworkInformation.IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpListeners())
                        if (endpoint.Port == 17362) running = true;
#endif
                    if (!running) {
#if AG_HARNESS
                        TestStarts++;
#else
                        if (!ValidFolder(approvedFolder)) throw new InvalidOperationException();
                        // No URL, path or command argument from the browser is executed.
                        var start = new System.Diagnostics.ProcessStartInfo(
                            System.IO.Path.Combine(approvedFolder,"AetherglassHelper.exe"),
                            "--act " + System.Diagnostics.Process.GetCurrentProcess().Id);
                        start.WorkingDirectory = approvedFolder;
                        start.UseShellExecute = false;
                        using (var child = System.Diagnostics.Process.Start(start)) {}
#endif
                        nextLaunch = DateTime.UtcNow.AddSeconds(15);
                        result = "starting";
                    }
                }
            } catch (Exception) { result = "failed"; }
        }
        string script = "window.aetherglassLaunch && window.aetherglassLaunch('" + result + "')";
        meter.GetType().GetMethod("ExecuteScript").Invoke(meter, new object[] {script});
    }

    private EventInfo signal;
    private Delegate handler;
    private Label status;
    private TabPage tab;
    private Button restore;
    private object lastMeter;
    private Timer overrideTimer;
    private bool temporary;

    // Keep the saved click-through flag intact while the user holds Ctrl+Shift.
    // This only changes the window belonging to the requesting MiniParse overlay.
    private void Override(bool enable)
    {
        if (temporary == enable) return;
        object form = Read(lastMeter, "Overlay");
        form.GetType().GetProperty("IsClickThru").SetValue(form, !enable, null);
        temporary = enable;
    }

    private void UpdateOverride(object sender, EventArgs args)
    {
        try {
            bool pass = (bool)Read(Read(lastMeter, "Config"), "IsClickThru");
            if (!pass) {
                temporary = false;
                overrideTimer.Stop();
                restore.Enabled = false;
                Notify(lastMeter);
                return;
            }
            Override(Control.ModifierKeys == (Keys.Control | Keys.Shift));
        } catch (Exception) {
            overrideTimer.Stop();
            status.Text = "Use OverlayPlugin to restore clicks.";
        }
    }

    public void InitPlugin(TabPage page, Label label)
    {
        tab = page;
        status = label;
        try {
            foreach (Assembly assembly in AppDomain.CurrentDomain.GetAssemblies()) {
                if (assembly.GetName().Name != "OverlayPlugin.Core") continue;
                Type api = assembly.GetType("RainbowMage.OverlayPlugin.OverlayApi");
                if (api != null) signal = api.GetEvent("SendMessage", BindingFlags.Static | BindingFlags.Public);
                if (signal != null) break;
            }
            if (signal == null) {
                status.Text = "Load OverlayPlugin first, then re-enable AetherglassControls.";
                return;
            }
            handler = Delegate.CreateDelegate(signal.EventHandlerType, this, GetType().GetMethod("OnMessage"));
            signal.AddEventHandler(null, handler);
            restore = new Button { Text = "Restore meter clicks", AutoSize = true, Enabled = false };
            restore.Click += delegate {
                try { if (lastMeter != null) Apply(lastMeter, "interact"); }
                catch (Exception) { status.Text = "Turn off click-through in OverlayPlugin."; }
            };
            overrideTimer = new Timer { Interval = 100 };
            overrideTimer.Tick += UpdateOverride;
            page.Controls.Add(restore);
            SetupLaunch(page);
            status.Text = "Aetherglass window controls ready";
        } catch (Exception) { status.Text = "Unsupported OverlayPlugin version. Use its window controls."; }
    }

    private static object Read(object target, string property)
    {
        return target.GetType().GetProperty(property).GetValue(target, null);
    }

    public void OnMessage(object sender, EventArgs message)
    {
        try {
            if ((string)Read(message, "Target") != "Aetherglass.Controls.v1") return;
            string command = (string)Read(message, "Message");
            if (command != "corners" && command != "loaded" && command != "lock" && command != "unlock" && command != "pass" && command != "interact") return;
            FieldInfo field = sender.GetType().GetField("receiver", BindingFlags.Instance | BindingFlags.NonPublic);
            if (field == null) return;
            object meter = field.GetValue(sender);
            if (meter == null || meter.GetType().Name != "MiniParseOverlay") return;
            tab.BeginInvoke((Action)delegate {
                if (handler == null) return;
                try { Apply(meter, command); }
                catch (Exception) { status.Text = "Control failed. Use the OverlayPlugin checkboxes."; }
            });
        } catch (Exception) { /* Ignore unrelated or incompatible senders. */ }
    }

    private void Apply(object meter, string command)
    {
        object config = Read(meter, "Config");
        Uri url;
        if (!Uri.TryCreate((string)Read(config, "Url"), UriKind.Absolute, out url)) return;
        bool local = url.IsFile && !url.IsUnc && url.AbsolutePath.EndsWith("/Aetherglass.html", StringComparison.OrdinalIgnoreCase);
        bool helper = url.Scheme == "http" && url.Host == "127.0.0.1" && url.Port == 17362 &&
            (url.AbsolutePath == "/Aetherglass.html" || url.AbsolutePath == "/");
        bool pages = url.Scheme == "https" && url.IsDefaultPort && url.Host == "toxicrayquaza.github.io" &&
            System.Text.RegularExpressions.Regex.IsMatch(url.AbsolutePath, @"^/Aetherglass-Overlay/(index\.html|versions/v\d+\.\d+\.\d+(-beta)?/Aetherglass\.html)?$");
        if (url.UserInfo.Length != 0) return;
        if (command == "loaded") {
            if (helper || pages) MeterLoaded(meter);
            return;
        }
        if (!local && !helper && !pages) return;
        if (command == "corners") {
#if !AG_HARNESS
            AttachCorners(meter, config);
#endif
            return;
        }
        bool locking = command == "lock" || command == "unlock";
        string property = locking ? "IsLocked" : "IsClickThru";
        if (!locking && lastMeter != null) Override(false);
        config.GetType().GetProperty(property).SetValue(config, command == "lock" || command == "pass", null);
        bool pass = (bool)Read(config, "IsClickThru");
        if (!locking) {
            lastMeter = meter;
            restore.Enabled = pass;
            overrideTimer.Enabled = pass;
        }
        Notify(meter);
    }

    private void Notify(object meter)
    {
        object config = Read(meter, "Config");
        bool locked = (bool)Read(config, "IsLocked");
        bool pass = (bool)Read(config, "IsClickThru");
        string script = "window.aetherglassState && window.aetherglassState(" +
            (locked ? "true" : "false") + "," + (pass ? "true" : "false") + ")";
        meter.GetType().GetMethod("ExecuteScript").Invoke(meter, new object[] {script});
        status.Text = pass ? "Click-through enabled. Use Restore meter clicks to interact." : "Aetherglass controls active";
    }

    // Same Windows hit codes used by OverlayPlugin for its native SE grip.
    internal static int HitCorner(int x, int y, int width, int height, bool locked)
    {
        if (locked || x < 0 || y < 0 || x >= width || y >= height) return 0;
        if (y < 21) return x < 21 ? 13 : x >= width-21 ? 14 : 0;
        if (y >= height-21) return x < 21 ? 16 : x >= width-21 ? 17 : 0;
        return 0;
    }

#if !AG_HARNESS
    private readonly System.Collections.Generic.List<CornerWindow> corners =
        new System.Collections.Generic.List<CornerWindow>();

    private sealed class CornerWindow : NativeWindow
    {
        private readonly Form form;
        private readonly object config;
        private readonly string url;

        public CornerWindow(Form window, object settings)
        {
            form = window;
            config = settings;
            url = (string)Read(config, "Url");
            AssignHandle(form.Handle);
        }

        protected override void WndProc(ref Message message)
        {
            base.WndProc(ref message);
            if (message.Msg != 0x84 || message.Result != (IntPtr)1) return; // WM_NCHITTEST, HTCLIENT
            try {
                long packed = message.LParam.ToInt64();
                var point = form.PointToClient(new System.Drawing.Point(
                    unchecked((short)packed), unchecked((short)(packed >> 16))));
                int hit = HitCorner(point.X, point.Y, form.ClientSize.Width, form.ClientSize.Height, false);
                if (hit != 0 && url == (string)Read(config, "Url") &&
                    !(bool)Read(config, "IsLocked") && !(bool)Read(form, "Locked") &&
                    !(bool)Read(config, "IsClickThru")) message.Result = (IntPtr)hit;
            } catch (Exception) { /* Leave the original window result on teardown. */ }
        }
    }

    private void AttachCorners(object meter, object config)
    {
        Form form = Read(meter, "Overlay") as Form;
        if (form == null || form.IsDisposed || !form.IsHandleCreated || form.InvokeRequired) return;
        for (int i=corners.Count-1; i>=0; --i) {
            if (corners[i].Handle == form.Handle) corners[i].ReleaseHandle();
            if (corners[i].Handle == IntPtr.Zero) corners.RemoveAt(i);
        }
        corners.Add(new CornerWindow(form, config));
        meter.GetType().GetMethod("ExecuteScript").Invoke(meter, new object[] {
            "window.aetherglassCorners && window.aetherglassCorners()" });
    }
#endif

    public void DeInitPlugin()
    {
        if (signal != null && handler != null) signal.RemoveEventHandler(null, handler);
        handler = null;
#if !AG_HARNESS
        foreach (var corner in corners) if (corner.Handle != IntPtr.Zero) corner.ReleaseHandle();
        corners.Clear();
#endif
        if (overrideTimer != null) overrideTimer.Dispose();
        try { Override(false); } catch (Exception) {}
        lastMeter = null;
        if (restore != null) restore.Dispose();
        if (launchOption != null) launchOption.Dispose();
        if (status != null) status.Text = "Aetherglass controls stopped";
    }
}
