// Run the real site over loopback HTTP. Each test owns its server, browser profile and port.
const {spawn} = require("node:child_process");
const {once} = require("node:events");
const {existsSync} = require("node:fs");
const fs = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const {setTimeout: delay} = require("node:timers/promises");

const root = path.resolve(__dirname, "../..");
const chrome = [process.env.CHROME_BIN, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(file => file && existsSync(file));
const mime = {".mjs":"text/javascript", ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".png":"image/png", ".svg":"image/svg+xml", ".json":"application/json"};

async function until(read, description, timeout = 25000) {
  const end = Date.now() + timeout;
  do {
    const value = await read();
    if (value) return value;
    await delay(100);
  } while (Date.now() < end);
  throw Error("Tiempo agotado: " + description);
}

function serve(request, response) {
  const pathname = new URL(request.url, "http://localhost").pathname;
  const file = path.resolve(root, "." + decodeURIComponent(pathname));
  if (!file.startsWith(root + path.sep) || path.relative(root,file).split(path.sep).some(s => s.startsWith("."))) {
    response.writeHead(404).end();
    return;
  }
  fs.readFile(file).then(
    body => response.writeHead(200, {"Content-Type": mime[path.extname(file)] || "application/octet-stream"}).end(body),
    () => response.writeHead(404).end()
  );
}

async function withPage(route, run, initScript) {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(),"fa360-browser-"));
  const server = http.createServer(serve);
  let browser, closed, socket;
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const proxy = process.env.https_proxy || process.env.HTTPS_PROXY;
    browser = spawn(chrome, ["--headless=new","--no-sandbox","--disable-gpu","--disable-dev-shm-usage",
      "--disable-background-networking","--no-first-run","--window-size=1440,1120","--remote-debugging-port=0",
      "--user-data-dir="+profile,...(proxy ? ["--proxy-server="+proxy] : []),"about:blank"],{stdio:"ignore"});
    closed = once(browser,"close");
    const portFile = path.join(profile,"DevToolsActivePort");
    await until(()=>existsSync(portFile),"puerto de Chromium",20000);
    const port = (await fs.readFile(portFile,"utf8")).split("\n")[0];
    const pages = await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
    socket = new WebSocket(pages.find(p=>p.type==="page").webSocketDebuggerUrl);
    await once(socket,"open");
    let next = 0;
    const pending = new Map();
    socket.addEventListener("message",e=>{
      const msg=JSON.parse(e.data), done=pending.get(msg.id);
      if(done){pending.delete(msg.id);done(msg)}
    });
    function send(method,params={}) {
      const id=++next;
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{pending.delete(id);reject(Error("Chromium: "+method))},15000);
        pending.set(id,msg=>{clearTimeout(timer);if(msg.error)reject(Error(msg.error.message));else resolve(msg.result)});
        socket.send(JSON.stringify({id,method,params}));
      });
    }
    async function evaluate(expression) {
      const value=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
      if(value.exceptionDetails)throw Error(value.exceptionDetails.exception?.description || value.exceptionDetails.text);
      return value.result.value;
    }
    if(initScript){
      await send("Page.enable");
      await send("Page.addScriptToEvaluateOnNewDocument",{source:initScript});
    }
    const nav=await send("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/"+route});
    if(nav.errorText)throw Error(nav.errorText);
    await run({send,evaluate,wait:expression=>until(()=>evaluate(expression),expression)});
  } finally {
    socket?.close();
    if(browser){browser.kill();await closed}
    server.closeAllConnections();
    server.close();
    await fs.rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});
  }
}
module.exports={chrome,withPage};
