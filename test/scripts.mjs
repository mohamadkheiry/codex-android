// Run from the repository after building the fixture.
import {chromium} from "playwright-core";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const template=readFileSync("build/x64-fixture/runner.html","utf8");
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,timeout:90000});
try {
  for (const [path, files, pattern] of [
    ["test.py", {"calc.py":"def add(a,b):\n return a+b\n","test.py":"from calc import add\nassert add(5,2)==7\nprint('Python OK')"}, /Exit code: 0\nPython OK/],
    ["test.js", {"math.js":"module.exports=x=>x+1","test.js":"console.log('JavaScript OK',require('./math')(7))"}, /Exit code: 0\nJavaScript OK 8/],
    ["broken.py", {"broken.py":"assert False"}, /Exit code: 1/],
    ["network.js", {"network.js":"module.exports=fetch('https://studio.invalid/').then(()=>{throw Error('network access')},()=>console.log('blocked'))"}, /Exit code: 0\nblocked/],
  ]) {
    const page=await browser.newPage();
    page.on("pageerror",err=>console.log(err.message.slice(0,200)));
    page.on("console",msg=>console.log(msg.text().slice(0,200)));
    const data={path,files,python:path.endsWith(".py")};
    const html=template.replace("__INPUT__",Buffer.from(JSON.stringify(data)).toString("base64"));
    await page.goto("data:text/html;base64,"+Buffer.from(html).toString("base64"));
    await page.waitForFunction(()=>!!window.result, null, {timeout:30000});
    const result=await page.evaluate(()=>window.result);
    console.log(path,result.slice(0,240));
    assert.match(result,pattern);
    await page.close();
  }
} finally { await browser.close(); }
