// Load this source file after OverlayPlugin in ACT's Plugins tab.
// Only the sending MiniParse overlay can change its own two window flags.
// The host API is resolved at runtime so ACT can compile this without extra refs.
using System;
using System.Reflection;
using System.Windows.Forms;
using Advanced_Combat_Tracker;

public sealed class AetherglassControls : IActPluginV1
{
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
            if (command != "lock" && command != "unlock" && command != "pass" && command != "interact") return;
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
        if (!local && !helper) return;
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

    public void DeInitPlugin()
    {
        if (signal != null && handler != null) signal.RemoveEventHandler(null, handler);
        handler = null;
        if (overrideTimer != null) overrideTimer.Dispose();
        try { Override(false); } catch (Exception) {}
        lastMeter = null;
        if (restore != null) restore.Dispose();
        if (status != null) status.Text = "Aetherglass controls stopped";
    }
}
