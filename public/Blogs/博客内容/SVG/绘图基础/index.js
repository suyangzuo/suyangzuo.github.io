(async () => {
  try {
    const 响应 = await fetch("./博客内容/SVG/绘图基础/paint-style.js");
    if (!响应.ok) throw new Error(`HTTP ${响应.status}`);
    const 代码 = await 响应.text();
    if (!document.getElementById("cvs-描边")) return;
    new Function(代码)();
  } catch (错误) {
    console.error("加载绘图样式脚本失败:", 错误);
  }
})();
