// Each object points to one published work. File names and downloads come from the site catalogue.
const exhibits={
  lens:["引力透镜","望远镜","观测","assets/einstein-ring.webp"],
  siln:["Si–LN 时空光子计算","光路图","查看"],
  "diamond-gan":["金刚石–GaN 异质集成","晶片","查看","works/diamond-gan/model.webp"],
  tfln:["纯薄膜铌酸锂光学神经网络","波导手稿","查看"],
  quantum:["量子力学讲义","星环仪","翻阅"],
  convection:["热对流斑图","铜锅","观察","notes/convection.webp"],
  "home-menu":["家庭点菜","茶壶","点菜"],
  qingli:["青历","台历","翻看"],
  attention:["专注与任务规划","座钟","查看"],
  papers:["Aurora Papers","批注夹","翻阅"],
  "pku-report":["物理实验报告模板","钢笔与墨水","取用"],
  vscode:["VS Code 个人配置","打字机","取用"],
  "latex-preview":["LaTeX 实时预览","卷轴","展开"],
  "literature-search":["科技文献检索","放大镜","查阅"],
  tem:["TEM 衍射标定","显微镜","观察"],
  "optical-pumping":["光泵浦磁共振","线圈","观察"],
  "electro-optic":["晶体电光效应","光具座","观察"],
  beta:["β 粒子相对论模拟","示波屏","查看"],
  slides:["Slide Maker","幻灯机","放映"],
  functions:["函数与方程","小黑板","看题"],
  lithography:["光刻机发展调研","晶圆","翻阅"],
  "class-notes":["课堂手稿","旧笔记本","翻阅"]
};
const previews=new Set(["siln","tfln","papers","pku-report","qingli","home-menu","tem","optical-pumping","electro-optic","beta","quantum"]);
const journal={convection:"convection","electro-optic":"optics",lens:"lensing",quantum:"quantum"};
const shortNames={
  quantum:"讲义全文 · 51 页",lithography:"课程汇报 · 20 页",slides:"修订与复核记录",
  functions:"教师版节选","literature-search":"教学视频旁白","pku-report":"LaTeX 模板"
};

export async function collection(){
  const response=await fetch("works/catalogue.json");
  if(!response.ok)throw Error("作品目录加载失败");
  const catalogue=await response.json();
  const result={};
  for(const [id,[label,object,action,art]] of Object.entries(exhibits)){
    const books=(catalogue[id]||[]).map(({file,label:caption})=>({
      title:shortNames[id]||caption,href:file,
      pdf:file.endsWith(".pdf")?file.slice(6):undefined,
      inline:file.endsWith(".html")&&id!=="class-notes",
      download:/\.(csv|zip)$/.test(file)
    }));
    if(journal[id])books.push({title:"学习手记",href:"notes/#"+journal[id],inline:true});
    result[id]={id,kind:"exhibit",label,object,action,meta:object,href:"projects/"+id+"/",
      image:art||(previews.has(id)?"assets/previews/"+id+".webp":null),books};
  }
  result.journal={id:"journal",kind:"exhibit",label:"学习手记",object:"皮面手札",action:"翻阅",meta:"湖边手札",
    href:"notes/",books:Object.entries(journal).map(([key,section])=>({
      title:result[key].label,href:"notes/#"+section,inline:true
    }))};
  // Keep the older handwritten excerpts alongside the original course shelf.
  try {
    const archive=await fetch("works/class-notes/index.html");
    if(archive.ok){
      const doc=new DOMParser().parseFromString(await archive.text(),"text/html");
      for(const link of doc.querySelectorAll("a.entry")){
        const file=link.getAttribute("href");
        if(!/^[a-z-]+(?:\.read)?\.html$/.test(file))continue;
        const pdf=file.endsWith(".read.html")?"class-notes/"+file.replace(".read.html",".pdf"):null;
        result["class-notes"].books.push({title:link.querySelector("strong").textContent,
          href:"works/class-notes/"+file,pdf,inline:!pdf});
      }
    }
  } catch { /* The complete notebook index remains linked. */ }
  return result;
}
