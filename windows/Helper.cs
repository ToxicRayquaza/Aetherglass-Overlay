using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Windows.Forms;
using System.Reflection;

[assembly: AssemblyVersion("1.6.0.0")]
[assembly: AssemblyProduct("Aetherglass Helper")]
sealed class Helper : Form {
    static readonly Color Ink=Color.FromArgb(15,23,37), PanelColor=Color.FromArgb(25,37,55),
        Gold=Color.FromArgb(251,211,140), Muted=Color.FromArgb(174,191,213),
        Green=Color.FromArgb(108,231,189), Red=Color.FromArgb(255,159,151);
    static string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Aetherglass");
    static string PathFor(string file){return Path.Combine(root,file);}
    static string vault="fflogs-v2.dpapi", trust="meter-v151.dpapi";
    TextBox client,secret;
    CheckBox remember,background,follow;
    Label summary,helper,api,device,info;
    Button copy,forget,revoke;
    Process worker,act;
    NotifyIcon tray;
    bool exit,pendingSave;
    string id="",password="",code="",runtime;
    Timer timer=new Timer();
    static string Encode(string s){return Convert.ToBase64String(Encoding.UTF8.GetBytes(s));}
    static string Protect(string text){
        return BitConverter.ToString(ProtectedData.Protect(Encoding.Unicode.GetBytes(text),null,DataProtectionScope.CurrentUser)).Replace("-","").ToLowerInvariant();
    }
    static string ReadSecret(string hex){
        byte[] data=new byte[hex.Length/2];
        for(int i=0;i<data.Length;i++)data[i]=Convert.ToByte(hex.Substring(i*2,2),16);
        return Encoding.Unicode.GetString(ProtectedData.Unprotect(data,null,DataProtectionScope.CurrentUser));
    }
    static void Write(string file,params string[] values){
        string temp=PathFor(Guid.NewGuid().ToString("N"));
        File.WriteAllLines(temp,values);
        if(File.Exists(PathFor(file)))File.Replace(temp,PathFor(file),null);
        else File.Move(temp,PathFor(file));
    }
    static string Digest(Stream s){
        using(var hash=SHA256.Create())return BitConverter.ToString(hash.ComputeHash(s)).Replace("-","").ToLowerInvariant();
    }
    // Build-generated hash manifest covers the embedded Node runtime, pages and server.
    static string Unpack(){
        var assembly=Assembly.GetExecutingAssembly();
        string folder=PathFor("runtime-"+Payload.Version);
        foreach(string row in Payload.Files){
            string[] parts=row.Split('|');
            string dest=Path.Combine(folder,parts[0]);
            Directory.CreateDirectory(Path.GetDirectoryName(dest));
            if(!File.Exists(dest)){
                string tmp=dest+"."+Guid.NewGuid().ToString("N");
                using(var input=new GZipStream(assembly.GetManifestResourceStream(parts[0]),CompressionMode.Decompress))
                using(var output=File.Create(tmp))input.CopyTo(output);
                File.Move(tmp,dest);
            }
            using(var f=File.OpenRead(dest))if(Digest(f)!=parts[1])throw new InvalidDataException();
        }
        return folder;
    }
    Label L(string t,int x,int y,int w,int h,float size,Color color,bool bold=false){
        var l=new Label{Text=t,ForeColor=color,Font=new Font("Segoe UI",size,bold?FontStyle.Bold:FontStyle.Regular),
            TextAlign=ContentAlignment.MiddleLeft,BackColor=Color.Transparent,UseMnemonic=false};
        l.SetBounds(x,y,w,h);Controls.Add(l);return l;
    }
    Button B(string text,int x,int y,int w,Action click,bool primary=false){
        var b=new Button{Text=text,BackColor=primary?Gold:Color.FromArgb(42,60,83),ForeColor=primary?Ink:Color.White,
            FlatStyle=FlatStyle.Flat,Cursor=Cursors.Hand,Font=new Font("Segoe UI",9,FontStyle.Bold)};
        b.FlatAppearance.BorderSize=0;b.SetBounds(x,y,w,35);
        b.Click+=delegate{try{click();}catch{Notice("Action failed. Check Windows permissions and retry.",Red);}};
        Controls.Add(b);return b;
    }
    CheckBox Option(string text,int y){
        var c=new CheckBox{Text=text,ForeColor=Color.White,BackColor=Color.Transparent};
        c.SetBounds(30,y,475,27);Controls.Add(c);return c;
    }
    TextBox Field(int y,string name){
        var t=new TextBox{UseSystemPasswordChar=true,AccessibleName=name,BackColor=Ink,ForeColor=Color.White,BorderStyle=BorderStyle.FixedSingle,Font=new Font("Segoe UI",11)};
        t.SetBounds(167,y,337,29);Controls.Add(t);return t;
    }
    protected override void OnPaint(PaintEventArgs e){
        base.OnPaint(e);
        using(var brush=new SolidBrush(PanelColor))
            foreach(var r in new Rectangle[]{new Rectangle(14,83,506,81),new Rectangle(14,178,506,211),new Rectangle(14,403,506,122)})
                e.Graphics.FillRectangle(brush,r);
        using(var pen=new Pen(Gold,2)){
            e.Graphics.SmoothingMode=System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
            e.Graphics.DrawPolygon(pen,new Point[]{new Point(39,16),new Point(57,41),new Point(39,66),new Point(21,41)});
            e.Graphics.DrawPolygon(pen,new Point[]{new Point(39,26),new Point(45,41),new Point(39,56),new Point(33,41)});
        }
    }
    readonly System.Collections.Generic.List<string> history=new System.Collections.Generic.List<string>();
    void Notice(string text, Color color){
        info.Text=text;info.ForeColor=color;
        if(history.Count>=25)history.RemoveAt(0);
        history.Add(DateTime.Now.ToShortTimeString()+"   "+text);
    }
    void Diagnostics(){
        MessageBox.Show(this,string.Join(Environment.NewLine,history.ToArray()),"Aetherglass • Recent activity",MessageBoxButtons.OK,MessageBoxIcon.Information);
    }
    void Status(bool online,bool verified,bool paired,bool saved){
        helper.Text=online?"●  Running":"●  Offline";helper.ForeColor=online?Green:Red;
        api.Text=verified?"●  Verified":"●  Unverified";api.ForeColor=verified?Green:Muted;
        device.Text=paired?"●  Trusted":"○  Manual";device.ForeColor=paired?Green:Muted;
        summary.Text=saved?"Saved for this Windows account":"Sign in with a private FFLogs V2 client";
        copy.Enabled=online;forget.Enabled=saved||id.Length>0;revoke.Enabled=paired||online;
    }
    void RefreshStatus(bool verified=false){
        Status(code.Length>0,verified,File.Exists(PathFor(trust)),File.Exists(PathFor(vault)));
    }
    Helper(){
        Text="Aetherglass  •  FFLogs Helper";Font=new Font("Segoe UI",10);
        AutoScaleMode=AutoScaleMode.None;AutoScroll=true;BackColor=Ink;ClientSize=new Size(534,682);
        FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;StartPosition=FormStartPosition.CenterScreen;
        L("Aetherglass",72,10,310,38,19,Color.White,true);
        L("FFLOGS   /   DESKTOP HELPER",75,45,335,24,9,Gold,true);
        L("1.6",420,26,100,26,9,Muted,true);
        L("LOCAL HELPER",30,94,154,23,9,Muted,true);
        L("FFLOGS API",200,94,150,23,9,Muted,true);
        L("HOSTED METER",355,94,158,23,9,Muted,true);
        helper=L("",30,117,160,33,12,Muted,true);api=L("",200,117,150,33,12,Muted,true);
        device=L("",355,117,150,33,12,Muted,true);
        L("01    SIGN-IN",30,187,123,25,9,Gold,true);
        summary=L("",167,186,340,27,9,Muted);
        L("Client ID",30,223,129,26,10,Color.White);client=Field(223,"Client ID");
        L("Client secret",30,263,129,26,10,Color.White);secret=Field(263,"Client secret");
        remember=Option("Save sign-in with Windows encryption (DPAPI)",302);
        B("Connect",30,338,140,Connect,true);
        B("Reconnect",180,338,141,Restart);
        forget=B("Forget sign-in",331,338,173,delegate{
            if(!Confirm("Remove the saved FFLogs login and disconnect?"))return;
            File.Delete(PathFor(vault));remember.Checked=pendingSave=false;
            id=password=client.Text=secret.Text="";Restart();
        });
        L("02    HOSTED PAIRING",30,411,440,26,9,Gold,true);
        L("In the meter, open Settings → FFLogs, paste, then pair.",30,439,475,25,10,Muted);
        copy=B("Copy pairing code",30,476,225,delegate{
            Clipboard.SetText(code); Notice("Code copied. Keep it private until the helper restarts.",Gold);
        });
        revoke=B("Revoke meter",265,476,239,delegate{
            if(!Confirm("Remove meter trust and expire all current pairing codes?"))return;
            File.Delete(PathFor(trust));Restart();
        });
        background=Option("Start in the tray when launched by ACT",536);
        follow=Option("Exit with ACT when it starts this helper",565);
        L("Closing this window keeps the helper in the tray.",30,602,475,24,9,Muted);
        info=L("",30,631,480,44,9,Green,true);
        Status(false,false,false,false);
    }
    bool Confirm(string question){return MessageBox.Show(this,question,"Aetherglass",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes;}
    void Open(){Show();WindowState=FormWindowState.Normal;Activate();}
    void Connect(){
        if(client.Text.Trim()==""||secret.Text.Trim()==""){Notice("Enter both fields. Reconnect reuses the current sign-in.",Gold);return;}
        if(!remember.Checked&&File.Exists(PathFor(vault))){
            if(!Confirm("Remove the previously saved sign-in and use this one for this session only?"))return;
            File.Delete(PathFor(vault));
        }
        id=client.Text.Trim();password=secret.Text.Trim();client.Clear();secret.Clear();
        pendingSave=remember.Checked;Restart();
    }
    void Stop(){
        var old=worker;worker=null;code="";
        if(old==null)return;
        try{old.StandardInput.Close();if(!old.WaitForExit(1500))old.Kill();}catch{}
        old.Dispose();
    }
    void Restart(){
        Stop();RefreshStatus();
        try{
            string key="";
            try{if(File.Exists(PathFor(trust)))key=ReadSecret(File.ReadAllText(PathFor(trust)).Trim());}
            catch{Notice("Unable to read meter trust. Revoke it and pair again.",Red);}
            var start=new ProcessStartInfo(Path.Combine(runtime,"node.exe"),"desktop.js"){
                WorkingDirectory=runtime,UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true};
            foreach(string env in new[]{"NODE_OPTIONS","NODE_PATH","NODE_EXTRA_CA_CERTS","NODE_TLS_REJECT_UNAUTHORIZED","FFLOGS_CLIENT_ID","FFLOGS_CLIENT_SECRET"})start.EnvironmentVariables.Remove(env);
            var p=new Process{StartInfo=start,EnableRaisingEvents=true};
            p.OutputDataReceived+=delegate(object sender,DataReceivedEventArgs args){
                try{BeginInvoke((Action)delegate{if(worker==p)Message(args.Data);});}catch{}
            };
            worker=p;p.Start();p.BeginOutputReadLine();p.BeginErrorReadLine();
            p.StandardInput.WriteLine(Encode(id)+"|"+Encode(password)+"|"+Encode(key));
            Notice("Starting local helper…",Muted);
        }catch{Stop();Notice("Startup failed. Check the installation and saved meter trust.",Red);Open();}
    }
    void Message(string msg){
        try{
            if(msg==null||msg=="busy"){
                code="";RefreshStatus();Notice("Helper stopped. Close other helpers on port 17362 and reconnect.",Red);Open();return;
            }
            if(msg.StartsWith("ready ")){
                code=msg.Substring(6);RefreshStatus();
                Notice(id==""?"Ready for setup. Enter your FFLogs credentials.":"Checking FFLogs…",Gold);
            }
            if(msg=="verified"){
                if(pendingSave){Write(vault,Protect(id),Protect(password));pendingSave=false;}
                RefreshStatus(true);Notice("FFLogs verified. The helper can run in the background.",Green);
            }
            if(msg=="failed"){RefreshStatus();Notice("Verification failed. Check the client and network, then reconnect.",Red);Open();}
            if(msg.StartsWith("approve ")){
                string[] parts=msg.Split(' ');var before=DateTime.UtcNow;
                var owner=worker;Open();
                bool allow=Confirm("Remember this hosted meter for public FFLogs lookups? Only approve if you just requested pairing on the official Aetherglass page. This replaces any previous meter.");
                if(owner!=worker)return;
                allow=allow&&(DateTime.UtcNow-before).TotalSeconds<36;
                if(allow){Write(trust,Protect(parts[2]));RefreshStatus(api.Text.Contains("Verified"));}
                owner.StandardInput.WriteLine(parts[1]+(allow?" yes":" no"));
                Notice(allow?"Meter trusted. Revoke here to end its access.":"Request declined or expired.",Gold);
            }
        }catch{Notice("Windows could not save or complete the request. Check access.",Red);}
    }

    void Init(string[] args){
        Directory.CreateDirectory(root);
        runtime=Unpack();
        int pid;
        if(args.Length==2&&args[0]=="--act"&&int.TryParse(args[1],out pid)){
            try{act=Process.GetProcessById(pid);}catch{}
        }
        var prefs=PathFor("desktop-options.txt");
        if(File.Exists(prefs)){
            string flags=File.ReadAllText(prefs);
            background.Checked=flags.Contains("tray");follow.Checked=flags.Contains("follow");
        }
        EventHandler save=delegate{
            try{Write("desktop-options.txt",(background.Checked?"tray":"")+" "+(follow.Checked?"follow":""));}
            catch{Notice("Could not save options.",Red);}
        };
        background.CheckedChanged+=save;follow.CheckedChanged+=save;
        var menu=new ContextMenuStrip();
        menu.Items.Add("Open Aetherglass",null,delegate{Open();});
        menu.Items.Add("Reconnect",null,delegate{Restart();});
        menu.Items.Add("Recent activity",null,delegate{Open();Diagnostics();});
        menu.Items.Add("Revoke meter",null,delegate{Open();revoke.PerformClick();});
        menu.Items.Add("Forget sign-in",null,delegate{Open();forget.PerformClick();});
        menu.Items.Add("Exit",null,delegate{exit=true;Close();});
        tray=new NotifyIcon{Icon=SystemIcons.Information,Visible=true,ContextMenuStrip=menu,Text="Aetherglass Helper"};
        tray.DoubleClick+=delegate{Open();};
        FormClosing+=delegate(object source,FormClosingEventArgs e){
            if(!exit&&e.CloseReason==CloseReason.UserClosing){e.Cancel=true;Hide();return;}
            Stop();timer.Stop();tray.Dispose();
        };
        timer.Interval=1200;
        timer.Tick+=delegate{
            try{if(act!=null&&follow.Checked&&act.HasExited){exit=true;Close();}}
            catch{act=null;Notice("Unable to monitor ACT. Exit from the tray instead.",Gold);}
        };
        timer.Start();
        try{
            if(File.Exists(PathFor(vault))){
                string[] lines=File.ReadAllLines(PathFor(vault));
                string savedId=ReadSecret(lines[0]);password=ReadSecret(lines[1]);id=savedId;
                remember.Checked=true;
            }
        }catch{Notice("Unable to read saved credentials. Forget sign-in to reset.",Red);}
        Shown+=delegate{Restart();if(act!=null&&background.Checked&&id!="")Hide();};
    }
#if PREVIEW
    static void Screenshot(Helper f,string name){
        f.Refresh();Application.DoEvents();
        using(var b=new Bitmap(f.Width,f.Height)){
            f.DrawToBitmap(b,new Rectangle(0,0,b.Width,b.Height));
            using(var crop=b.Clone(new Rectangle(f.PointToScreen(Point.Empty).X-f.Left,f.PointToScreen(Point.Empty).Y-f.Top,f.ClientSize.Width,f.ClientSize.Height),b.PixelFormat))
                crop.Save(name,System.Drawing.Imaging.ImageFormat.Png);
        }
    }
#endif
    [STAThread] static void Main(string[] args){
        Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
#if PREVIEW
        using(var f=new Helper()){
            f.StartPosition=FormStartPosition.Manual;f.Location=new Point(-6000,-6000);
            f.ShowInTaskbar=false;f.Show();Application.DoEvents();f.Notice("Ready for setup. Enter your FFLogs credentials.",Gold);
            f.Status(true,false,false,false);Screenshot(f,"Setup.png");
            f.Status(true,true,true,true);f.background.Checked=f.follow.Checked=f.remember.Checked=true;
            f.Notice("Meter trusted. Revoke here to end its access.",Green);Screenshot(f,"Connected.png");
            if(ReadSecret(Protect("dummy"))!="dummy")throw new Exception();
        }
#else
        bool first;
        using(var guard=new System.Threading.Mutex(true,@"Local\AetherglassDesktop151",out first)){
            if(!first){if(args.Length==0)MessageBox.Show("Aetherglass Helper is already in the tray.");return;}
            try{var f=new Helper();f.Init(args);Application.Run(f);}
            catch{MessageBox.Show("Could not start Aetherglass. Check Windows permissions and the application package.");}
        }
#endif
    }
}
