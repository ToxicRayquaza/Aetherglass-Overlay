// Define AG_HARNESS for simulated forms. Compile with AetherglassControls.cs to OverlayPlugin.Core.exe for the simulated host.
// Define FORMS and reference System.Windows.Forms to type-check against actual controls.
using System;
using System.Windows.Forms;
namespace Advanced_Combat_Tracker {
    public interface IActPluginV1 { void InitPlugin(TabPage page,Label label); void DeInitPlugin(); }
}
#if !FORMS
namespace System.Windows.Forms {
    public enum Keys {Control=1,Shift=2}
    public class Control { public static Keys ModifierKeys; }
    public class Timer {
        public static Timer Instance;
        public Timer(){Instance=this;}
        public event EventHandler Tick;
        public void Pulse(){if(Enabled) Tick(this, EventArgs.Empty);}
        public int Interval;
        public bool Enabled;
        public void Stop(){Enabled=false;}
        public void Dispose(){}
    }
    public class Label { public string Text; }
    public class TabPage {
        public System.Collections.ArrayList Controls = new System.Collections.ArrayList();
        public void BeginInvoke(Action fn) { fn(); }
    }
    public class Button {
        public string Text;
        public bool Enabled,AutoSize;
        public int Top;
        public event EventHandler Click;
        public void Press() { if (Enabled) Click(this, EventArgs.Empty); }
        public void Dispose() {}
    }
}
namespace RainbowMage.OverlayPlugin {
    public class Args : EventArgs {
        public string Message {get;set;}
        public string Target {get;set;}
    }
    public class Config {
        public string Url {get;set;}
        public bool IsLocked {get;set;}
        public bool IsClickThru {get;set;}
    }
    public class MiniParseOverlay {
        public Config Config {get;set;}
        public Config Overlay {get;set;}
        public string Last;
        public void ExecuteScript(string code){ Last=code; }
    }
    class OverlayApi {
        private readonly MiniParseOverlay receiver=new MiniParseOverlay {Config=new Config(),Overlay=new Config()};
        public static event EventHandler<Args> SendMessage;
        public void Send(string action) {
            if (SendMessage!=null) SendMessage(this,new Args{Target="Aetherglass.Controls.v1", Message=action});
        }
        public static void Main() {
            int[] expected = {13,14,16,17};
            for(int i=0;i<4;i++) {
                int x=i%2==0?4:590, y=i<2?4:330;
                if(AetherglassControls.HitCorner(x,y,599,338,false)!=expected[i] ||
                   AetherglassControls.HitCorner(x,y,599,338,true)!=0)throw new Exception("Corner");
            }
            if(AetherglassControls.HitCorner(300,4,599,338,false)!=0)throw new Exception("Header");
            var bridge=new AetherglassControls();
            var tab=new TabPage();
            bridge.InitPlugin(tab,new Label());
            var api=new OverlayApi();
            var config=api.receiver.Config;
            config.Url="https://example.org/Aetherglass.html";
            api.Send("loaded");
            if(api.receiver.Last!=null)throw new Exception("Remote startup");
            api.Send("pass");
            if(config.IsClickThru) throw new Exception("Origin");
            config.Url="https://toxicrayquaza.github.io/Aetherglass-Overlay/";
            api.Send("loaded");
            if(!api.receiver.Last.Contains("Launch('off')"))throw new Exception("Hosted auto-launch");
            api.Send("lock");
            if(!config.IsLocked)throw new Exception("Hosted lock");
            api.Send("unlock");
            config.Url="http://127.0.0.1:17362/Aetherglass.html";
            api.Send("loaded");
            if(!api.receiver.Last.Contains("Launch('off')"))throw new Exception("Auto-launch must default off");
#if AG_HARNESS
            bridge.TestApprove();
            bridge.TestListening=true;
            api.Send("loaded");
            if(bridge.TestStarts!=0)throw new Exception("Already running");
            bridge.TestListening=false;
            config.Url="https://example.org/Aetherglass.html";
            api.Send("loaded");
            if(bridge.TestStarts!=0)throw new Exception("Untrusted source");
            config.Url="https://toxicrayquaza.github.io/Aetherglass-Overlay/versions/v1.7.0/Aetherglass.html";
            api.Send("loaded");
            api.Send("loaded");
            if(bridge.TestStarts!=1)throw new Exception("Start once");
#endif
            api.Send("pass");
            api.Send("lock");
            if(!config.IsClickThru||!config.IsLocked||!api.receiver.Last.Contains("true,true")) throw new Exception("Enable");
            api.receiver.Overlay.IsClickThru=true;
            Control.ModifierKeys=Keys.Control|Keys.Shift;
            Timer.Instance.Pulse();
            if(api.receiver.Overlay.IsClickThru||!config.IsClickThru) throw new Exception("Override");
            Control.ModifierKeys=0;
            Timer.Instance.Pulse();
            if(!api.receiver.Overlay.IsClickThru) throw new Exception("Resume");
            ((Button)tab.Controls[0]).Press();
            if(config.IsClickThru||!config.IsLocked) throw new Exception("Recover");
            config.Url="file:///C:/Meter/Aetherglass.html";
            api.Send("unlock");
            if(config.IsLocked) throw new Exception("Unlock");
            bridge.DeInitPlugin();
            api.Send("lock");
            if(config.IsLocked) throw new Exception("Unsubscribe");
            Console.WriteLine("PASS simulated ACT bridge, source checks, independent toggles and recovery");
        }
    }
}
#endif
