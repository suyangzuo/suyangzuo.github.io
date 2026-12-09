const SVG图形 = document.getElementById("SVG尺寸图形");
const SVG代码 = document.getElementById("SVG尺寸代码");
const 宽度滑块 = document.getElementById("SVG宽度滑块");
const 高度滑块 = document.getElementById("SVG高度滑块");
const 宽度值 = document.getElementById("SVG宽度值");
const 高度值 = document.getElementById("SVG高度值");

function 更新滑块填充(滑块) {
  const 最小值 = Number(滑块.min);
  const 最大值 = Number(滑块.max);
  const 填充比例 = ((Number(滑块.value) - 最小值) / (最大值 - 最小值)) * 100;
  滑块.style.setProperty("--填充比例", `${填充比例}%`);
}

function 更新SVG尺寸() {
  const 宽度 = 宽度滑块.value;
  const 高度 = 高度滑块.value;

  SVG图形.setAttribute("width", 宽度);
  SVG图形.setAttribute("height", 高度);
  宽度值.querySelector(".SVG尺寸数值").textContent = 宽度;
  高度值.querySelector(".SVG尺寸数值").textContent = 高度;
  更新滑块填充(宽度滑块);
  更新滑块填充(高度滑块);

  const 代码文本 = `<svg width="${宽度}" height="${高度}"></svg>`;

  SVG代码.innerHTML = Prism.highlight(代码文本, Prism.languages.markup, "markup");
}

宽度滑块.addEventListener("input", 更新SVG尺寸);
高度滑块.addEventListener("input", 更新SVG尺寸);
更新SVG尺寸();

const viewBox图形 = document.getElementById("viewBox图形");
const viewBox代码 = document.getElementById("viewBox代码");
const viewBox重置 = document.getElementById("viewBox重置");
const viewBox宽度滑块 = document.getElementById("viewBox宽度滑块");
const viewBox高度滑块 = document.getElementById("viewBox高度滑块");
const viewBox关联 = document.getElementById("viewBox关联");
const viewBox滑块组 = ["最小X", "最小Y", "宽度", "高度"].map((名称) => ({
  滑块: document.getElementById(`viewBox${名称}滑块`),
  输出: document.getElementById(`viewBox${名称}值`),
}));

function 创建viewBox刻度元素(标签, 属性, 文本 = "") {
  const 元素 = document.createElementNS("http://www.w3.org/2000/svg", 标签);
  Object.entries(属性).forEach(([名称, 值]) => 元素.setAttribute(名称, 值));
  元素.textContent = 文本;
  return 元素;
}

function 绘制viewBox刻度() {
  const 横轴刻度 = document.getElementById("viewBox横轴刻度");
  const 纵轴刻度 = document.getElementById("viewBox纵轴刻度");

  for (let 刻度 = -200; 刻度 <= 600; 刻度 += 50) {
    if (刻度 === 0) continue;
    横轴刻度.append(
      创建viewBox刻度元素("line", {
        x1: 刻度,
        y1: 0,
        x2: 刻度,
        y2: 6,
        stroke: "#ffca6a",
        "stroke-opacity": 0.65,
      }),
      创建viewBox刻度元素(
        "text",
        { x: 刻度, y: 9, "text-anchor": "middle", "dominant-baseline": "text-before-edge" },
        刻度,
      ),
    );
  }

  for (let 刻度 = -200; 刻度 <= 400; 刻度 += 50) {
    if (刻度 === 0) continue;
    纵轴刻度.append(
      创建viewBox刻度元素("line", {
        x1: 0,
        y1: 刻度,
        x2: 6,
        y2: 刻度,
        stroke: "#ffca6a",
        "stroke-opacity": 0.65,
      }),
      创建viewBox刻度元素("text", { x: 10, y: 刻度, "text-anchor": "start", "dominant-baseline": "central" }, 刻度),
    );
  }
}

function 更新viewBox(事件) {
  if (viewBox关联.checked && 事件?.target === viewBox宽度滑块) {
    viewBox高度滑块.value = Number(viewBox宽度滑块.value) * (5 / 8);
  } else if (viewBox关联.checked && 事件?.target === viewBox高度滑块) {
    viewBox宽度滑块.value = Number(viewBox高度滑块.value) * (8 / 5);
  }

  const [最小X, 最小Y, 宽度, 高度] = viewBox滑块组.map(({ 滑块, 输出 }) => {
    const 数值 = Number(滑块.value);
    输出.querySelector(".SVG尺寸数值").textContent = Math.round(数值);
    更新滑块填充(滑块);
    return 数值;
  });
  const viewBox值 = `${最小X} ${最小Y} ${宽度} ${高度}`;

  viewBox图形.setAttribute("viewBox", viewBox值);
  if (viewBox关联.checked && !viewBox比例过渡) {
    viewBox图形.removeAttribute("preserveAspectRatio");
  } else {
    viewBox图形.setAttribute("preserveAspectRatio", "none");
  }
  const 宽高比属性 = viewBox关联.checked && !viewBox比例过渡 ? "" : '\n  preserveAspectRatio="none"';

  const 代码文本 = `<svg\n  width="480"\n  height="300"\n  viewBox="${viewBox值}"${宽高比属性}\n>\n</svg>`;
  viewBox代码.innerHTML = Prism.highlight(代码文本, Prism.languages.markup, "markup");
}

let viewBox参数动画;
let viewBox比例过渡 = false;
let viewBox拖拽状态;

function 启动viewBox参数动画(目标值) {
  cancelAnimationFrame(viewBox参数动画);

  const 开始时间 = performance.now();
  const 初始值 = viewBox滑块组.map(({ 滑块 }) => Number(滑块.value));
  viewBox比例过渡 = viewBox图形.getAttribute("preserveAspectRatio") === "none";

  function 执行动画(当前时间) {
    const 进度 = Math.min((当前时间 - 开始时间) / 250, 1);
    viewBox滑块组.forEach(({ 滑块 }, 索引) => {
      滑块.value = 初始值[索引] + (目标值[索引] - 初始值[索引]) * 进度;
    });
    更新viewBox();

    if (进度 < 1) {
      viewBox参数动画 = requestAnimationFrame(执行动画);
    } else {
      viewBox比例过渡 = false;
      更新viewBox();
    }
  }

  viewBox参数动画 = requestAnimationFrame(执行动画);
}

viewBox滑块组.forEach(({ 滑块 }) =>
  滑块.addEventListener("input", (事件) => {
    cancelAnimationFrame(viewBox参数动画);
    viewBox比例过渡 = false;
    更新viewBox(事件);
  }),
);
viewBox关联.addEventListener("change", () => {
  cancelAnimationFrame(viewBox参数动画);
  viewBox比例过渡 = false;

  if (viewBox关联.checked) {
    const 目标值 = viewBox滑块组.map(({ 滑块 }) => Number(滑块.value));
    目标值[3] = Number(viewBox宽度滑块.value) * (5 / 8);
    启动viewBox参数动画(目标值);
  } else {
    更新viewBox();
  }
});
viewBox重置.addEventListener("click", () => {
  viewBox关联.checked = true;
  启动viewBox参数动画(viewBox滑块组.map(({ 滑块 }) => Number(滑块.defaultValue)));
});
viewBox图形.addEventListener("pointerdown", (事件) => {
  if (事件.button !== 0 || !事件.isPrimary) return;

  cancelAnimationFrame(viewBox参数动画);
  viewBox比例过渡 = false;
  更新viewBox();
  const 屏幕坐标转换矩阵 = viewBox图形.getScreenCTM();
  if (!屏幕坐标转换矩阵) return;

  const 坐标转换矩阵 = 屏幕坐标转换矩阵.inverse();
  const 起点 = viewBox图形.createSVGPoint();
  起点.x = 事件.clientX;
  起点.y = 事件.clientY;
  viewBox拖拽状态 = {
    指针编号: 事件.pointerId,
    起点: 起点.matrixTransform(坐标转换矩阵),
    指针位置: { x: 事件.clientX, y: 事件.clientY },
    坐标转换矩阵,
    拖拽方向: null,
    Shift已按下: 事件.shiftKey,
    最小X: Number(viewBox滑块组[0].滑块.value),
    最小Y: Number(viewBox滑块组[1].滑块.value),
  };
  viewBox图形.setPointerCapture(事件.pointerId);
  viewBox图形.classList.add("坐标轴拖拽中");
  事件.preventDefault();
});

function 重置坐标轴拖拽基准(图形, 拖拽状态, 滑块组) {
  const 起点 = 图形.createSVGPoint();
  起点.x = 拖拽状态.指针位置.x;
  起点.y = 拖拽状态.指针位置.y;
  拖拽状态.起点 = 起点.matrixTransform(拖拽状态.坐标转换矩阵);
  拖拽状态.最小X = Number(滑块组[0].滑块.value);
  拖拽状态.最小Y = Number(滑块组[1].滑块.value);
}

function 同步坐标轴Shift状态(图形, 拖拽状态, 滑块组, 按住Shift) {
  if (!拖拽状态 || 拖拽状态.Shift已按下 === 按住Shift) return;

  重置坐标轴拖拽基准(图形, 拖拽状态, 滑块组);
  拖拽状态.拖拽方向 = null;
  拖拽状态.Shift已按下 = 按住Shift;
}

function 更新viewBox拖拽位置(按住Shift) {
  if (!viewBox拖拽状态) return;

  const 当前点 = viewBox图形.createSVGPoint();
  当前点.x = viewBox拖拽状态.指针位置.x;
  当前点.y = viewBox拖拽状态.指针位置.y;
  const 当前坐标 = 当前点.matrixTransform(viewBox拖拽状态.坐标转换矩阵);
  const 水平位移 = 当前坐标.x - viewBox拖拽状态.起点.x;
  const 垂直位移 = 当前坐标.y - viewBox拖拽状态.起点.y;
  if (!按住Shift) viewBox拖拽状态.拖拽方向 = null;
  const 水平拖拽 = viewBox拖拽状态.拖拽方向 === "水平";
  viewBox滑块组[0].滑块.value =
    按住Shift && !水平拖拽 ? viewBox拖拽状态.最小X : viewBox拖拽状态.最小X - 水平位移;
  viewBox滑块组[1].滑块.value =
    按住Shift && 水平拖拽 ? viewBox拖拽状态.最小Y : viewBox拖拽状态.最小Y - 垂直位移;
  更新viewBox();
}

viewBox图形.addEventListener("pointermove", (事件) => {
  if (!viewBox拖拽状态 || 事件.pointerId !== viewBox拖拽状态.指针编号) return;

  同步坐标轴Shift状态(viewBox图形, viewBox拖拽状态, viewBox滑块组, 事件.shiftKey);
  const 水平移动 = 事件.clientX - viewBox拖拽状态.指针位置.x;
  const 垂直移动 = 事件.clientY - viewBox拖拽状态.指针位置.y;
  if (事件.shiftKey && !viewBox拖拽状态.拖拽方向 && (水平移动 !== 0 || 垂直移动 !== 0)) {
    viewBox拖拽状态.拖拽方向 = Math.abs(水平移动) >= Math.abs(垂直移动) ? "水平" : "垂直";
  }
  viewBox拖拽状态.指针位置 = { x: 事件.clientX, y: 事件.clientY };
  更新viewBox拖拽位置(事件.shiftKey);
});

function 结束viewBox拖拽(事件) {
  if (!viewBox拖拽状态 || 事件.pointerId !== viewBox拖拽状态.指针编号) return;

  if (viewBox图形.hasPointerCapture(事件.pointerId)) {
    viewBox图形.releasePointerCapture(事件.pointerId);
  }
  viewBox拖拽状态 = null;
  viewBox图形.classList.remove("坐标轴拖拽中");
}

viewBox图形.addEventListener("pointerup", 结束viewBox拖拽);
viewBox图形.addEventListener("pointercancel", 结束viewBox拖拽);
viewBox图形.addEventListener("lostpointercapture", 结束viewBox拖拽);
绘制viewBox刻度();
更新viewBox();


const preserveAspectRatio图形 = document.getElementById("preserveAspectRatio图形");
const preserveAspectRatio内容 = document.getElementById("preserveAspectRatio内容");
const preserveAspectRatio图形描述 = document.getElementById("preserveAspectRatio图形描述");
const preserveAspectRatioViewBox矩形 = document.getElementById("preserveAspectRatio-viewBox矩形");
const preserveAspectRatioViewBox文本 = document.getElementById("preserveAspectRatio-viewBox文本");
const preserveAspectRatio代码 = document.getElementById("preserveAspectRatio代码");
const preserveAspectRatio状态 = document.getElementById("preserveAspectRatio状态");
const preserveAspectRatio重置 = document.getElementById("preserveAspectRatio重置");
const preserveAspectRatio关联 = document.getElementById("preserveAspectRatio关联");
const preserveAspectRatio宽度滑块 = document.getElementById("preserveAspectRatio宽度滑块");
const preserveAspectRatio高度滑块 = document.getElementById("preserveAspectRatio高度滑块");
const preserveAspectRatio视口按钮组 = document.querySelectorAll("[data-preserve-viewport]");
const preserveAspectRatio模式按钮组 = document.querySelectorAll("[data-preserve-mode]");
const preserveAspectRatio对齐按钮组 = document.querySelectorAll("[data-preserve-align]");
const preserveAspectRatio滑块组 = ["最小X", "最小Y", "宽度", "高度"].map((名称) => ({
  滑块: document.getElementById(`preserveAspectRatio${名称}滑块`),
  输出: document.getElementById(`preserveAspectRatio${名称}值`),
}));

let preserveAspectRatio当前视口 = "wide";
let preserveAspectRatio当前模式 = "meet";
let preserveAspectRatio当前对齐 = "xMidYMid";
let preserveAspectRatio当前映射;
let preserveAspectRatio参数动画;
let preserveAspectRatio拖拽状态;

function 绘制preserveAspectRatio刻度() {
  const 横轴刻度 = document.getElementById("preserveAspectRatio横轴刻度");
  const 纵轴刻度 = document.getElementById("preserveAspectRatio纵轴刻度");

  for (let 刻度 = -1500; 刻度 <= 1500; 刻度 += 50) {
    if (刻度 === 0) continue;
    横轴刻度.append(
      创建viewBox刻度元素("line", {
        x1: 刻度,
        y1: 0,
        x2: 刻度,
        y2: 6,
        stroke: "#ffca6a",
        "stroke-opacity": 0.65,
      }),
      创建viewBox刻度元素(
        "text",
        { x: 刻度, y: 9, "text-anchor": "middle", "dominant-baseline": "text-before-edge", class: "等宽" },
        刻度,
      ),
    );
    纵轴刻度.append(
      创建viewBox刻度元素("line", {
        x1: 0,
        y1: 刻度,
        x2: 6,
        y2: 刻度,
        stroke: "#ffca6a",
        "stroke-opacity": 0.65,
      }),
      创建viewBox刻度元素(
        "text",
        { x: 10, y: 刻度, "text-anchor": "start", "dominant-baseline": "central", class: "等宽" },
        刻度,
      ),
    );
  }
}

function 获取preserveAspectRatio状态(视口宽度, 视口高度, 画面宽度, 画面高度) {
  if (preserveAspectRatio当前模式 === "none") {
    return "viewBox填满SVG。";
  }

  const 水平对齐 = preserveAspectRatio当前对齐.match(/^x(?:Min|Mid|Max)/)[0];
  const 垂直对齐 = preserveAspectRatio当前对齐.match(/Y(?:Min|Mid|Max)$/)[0];
  const 水平位置 = { xMin: "左侧", xMid: "水平居中", xMax: "右侧" }[水平对齐];
  const 垂直位置 = { YMin: "顶部", YMid: "垂直居中", YMax: "底部" }[垂直对齐];
  const 视口比例 = 视口宽度 / 视口高度;
  const 画面比例 = 画面宽度 / 画面高度;
  const 比例相同 = Math.abs(视口比例 - 画面比例) < 0.0001;
  const 宽视口画面 = 视口比例 > 画面比例;

  if (比例相同) {
    return preserveAspectRatio当前模式 === "meet"
      ? "viewBox宽高比 = SVG宽高比，选项无意义"
      : "viewBox宽高比 = SVG宽高比，选项无意义";
  }

  if (preserveAspectRatio当前模式 === "meet") {
    return 宽视口画面
      ? `完整显示，左右留白；视口位于${水平位置}。`
      : `完整显示，上下留白；视口位于${垂直位置}。`;
  }

  return 宽视口画面
    ? `视口已填满，上下存在裁切；当前保留${垂直位置}。`
    : `视口已填满，左右存在裁切；当前保留${水平位置}。`;
}

function 获取preserveAspectRatio视口尺寸() {
  return preserveAspectRatio当前视口 === "wide" ? [720, 480] : [320, 480];
}

function 获取preserveAspectRatio尺寸单位(视口尺寸 = 获取preserveAspectRatio视口尺寸()) {
  return 视口尺寸[0] > 视口尺寸[1] ? [3, 2] : [2, 3];
}

function 匹配preserveAspectRatio尺寸(参数, 关联参考, 视口尺寸 = 获取preserveAspectRatio视口尺寸()) {
  const [最小X, 最小Y] = 参数;
  const [宽度单位, 高度单位] = 获取preserveAspectRatio尺寸单位(视口尺寸);
  const 参考值 = 关联参考 === "宽度" ? 参数[2] : 参数[3];
  const 参考单位 = 关联参考 === "宽度" ? 宽度单位 : 高度单位;
  const 最大倍数 = Math.floor(800 / Math.max(宽度单位, 高度单位));
  const 倍数 = Math.min(最大倍数, Math.max(1, Math.round(参考值 / 参考单位)));

  return [最小X, 最小Y, 倍数 * 宽度单位, 倍数 * 高度单位];
}

function 配置preserveAspectRatio滑块(同步关联 = false, 关联参考 = "高度") {
  const 已关联 = preserveAspectRatio关联.checked;
  const [宽度单位, 高度单位] = 获取preserveAspectRatio尺寸单位();
  let 宽度值 = Math.min(Number(preserveAspectRatio宽度滑块.value), 800);
  let 高度值 = Math.min(Number(preserveAspectRatio高度滑块.value), 800);

  preserveAspectRatio宽度滑块.min = 已关联 ? 宽度单位 : 1;
  preserveAspectRatio宽度滑块.step = 已关联 ? 宽度单位 : 1;
  preserveAspectRatio高度滑块.min = 已关联 ? 高度单位 : 1;
  preserveAspectRatio高度滑块.step = 已关联 ? 高度单位 : 1;

  if (同步关联 && 已关联) {
    [, , 宽度值, 高度值] = 匹配preserveAspectRatio尺寸([0, 0, 宽度值, 高度值], 关联参考);
  }

  preserveAspectRatio宽度滑块.value = 宽度值;
  preserveAspectRatio高度滑块.value = 高度值;
}

function 更新preserveAspectRatioViewBox矩形(最小X, 最小Y, 宽度, 高度) {
  preserveAspectRatioViewBox矩形.setAttribute("x", 最小X);
  preserveAspectRatioViewBox矩形.setAttribute("y", 最小Y);
  preserveAspectRatioViewBox矩形.setAttribute("width", 宽度);
  preserveAspectRatioViewBox矩形.setAttribute("height", 高度);

  preserveAspectRatioViewBox文本.textContent = "viewBox";
  preserveAspectRatioViewBox文本.setAttribute("x", 最小X + 宽度 / 2);
  preserveAspectRatioViewBox文本.setAttribute("y", 最小Y + 高度 / 2);
  preserveAspectRatioViewBox文本.setAttribute("font-size", 100);
  const 文本宽度 = preserveAspectRatioViewBox文本.getComputedTextLength();
  const 字体尺寸 = Math.min(高度 * 0.8, (100 * 宽度 * 0.84) / 文本宽度);
  preserveAspectRatioViewBox文本.setAttribute("font-size", Number(字体尺寸.toFixed(2)));
}

function 获取preserveAspectRatio属性值() {
  return preserveAspectRatio当前模式 === "none"
    ? "none"
    : `${preserveAspectRatio当前对齐} ${preserveAspectRatio当前模式}`;
}

function 计算preserveAspectRatio映射(视口尺寸, 画面参数, 属性值) {
  const [视口宽度, 视口高度] = 视口尺寸;
  const [最小X, 最小Y, 画面宽度, 画面高度] = 画面参数;
  const 水平缩放 = 视口宽度 / 画面宽度;
  const 垂直缩放 = 视口高度 / 画面高度;

  if (属性值 === "none") {
    return [水平缩放, 0, 0, 垂直缩放, -最小X * 水平缩放, -最小Y * 垂直缩放];
  }

  const 缩放比例 = 属性值.endsWith("slice")
    ? Math.max(水平缩放, 垂直缩放)
    : Math.min(水平缩放, 垂直缩放);
  const 水平对齐 = 属性值.match(/^x(?:Min|Mid|Max)/)[0];
  const 垂直对齐 = 属性值.match(/Y(?:Min|Mid|Max)/)[0];
  const 水平对齐比例 = { xMin: 0, xMid: 0.5, xMax: 1 }[水平对齐];
  const 垂直对齐比例 = { YMin: 0, YMid: 0.5, YMax: 1 }[垂直对齐];
  const 水平位移 = (视口宽度 - 画面宽度 * 缩放比例) * 水平对齐比例 - 最小X * 缩放比例;
  const 垂直位移 = (视口高度 - 画面高度 * 缩放比例) * 垂直对齐比例 - 最小Y * 缩放比例;

  return [缩放比例, 0, 0, 缩放比例, 水平位移, 垂直位移];
}

function 更新preserveAspectRatio(视口尺寸, 过渡映射) {
  const [视口宽度, 视口高度] = 视口尺寸 || 获取preserveAspectRatio视口尺寸();
  const 画面参数 = preserveAspectRatio滑块组.map(({ 滑块, 输出 }) => {
    const 数值 = Number(滑块.value);
    输出.querySelector(".SVG尺寸数值").textContent = Math.round(数值);
    更新滑块填充(滑块);
    return Number(数值.toFixed(2));
  });
  const [最小X, 最小Y, 画面宽度, 画面高度] = 画面参数;
  const viewBox值 = 画面参数.join(" ");
  const 属性值 = 获取preserveAspectRatio属性值();
  const 状态文本 = 获取preserveAspectRatio状态(视口宽度, 视口高度, 画面宽度, 画面高度);
  preserveAspectRatio当前映射 = 过渡映射 || 计算preserveAspectRatio映射([视口宽度, 视口高度], 画面参数, 属性值);

  preserveAspectRatio图形.setAttribute("width", Number(视口宽度.toFixed(2)));
  preserveAspectRatio图形.setAttribute("height", Number(视口高度.toFixed(2)));
  preserveAspectRatio图形.setAttribute(
    "viewBox",
    过渡映射 ? `0 0 ${视口宽度} ${视口高度}` : viewBox值,
  );
  preserveAspectRatio图形.setAttribute("preserveAspectRatio", 过渡映射 ? "none" : 属性值);
  if (过渡映射) {
    preserveAspectRatio内容.setAttribute("transform", `matrix(${过渡映射.join(" ")})`);
  } else {
    preserveAspectRatio内容.removeAttribute("transform");
  }
  更新preserveAspectRatioViewBox矩形(最小X, 最小Y, 画面宽度, 画面高度);
  preserveAspectRatio图形描述.textContent = 状态文本;
  preserveAspectRatio状态.textContent = 状态文本;

  preserveAspectRatio视口按钮组.forEach((按钮) => {
    按钮.setAttribute("aria-pressed", String(按钮.dataset.preserveViewport === preserveAspectRatio当前视口));
  });
  preserveAspectRatio模式按钮组.forEach((按钮) => {
    按钮.setAttribute("aria-pressed", String(按钮.dataset.preserveMode === preserveAspectRatio当前模式));
  });
  preserveAspectRatio对齐按钮组.forEach((按钮) => {
    按钮.setAttribute("aria-pressed", String(按钮.dataset.preserveAlign === preserveAspectRatio当前对齐));
    按钮.disabled = preserveAspectRatio当前模式 === "none";
  });

  const 代码文本 = `<svg
  width="${Number(视口宽度.toFixed(2))}"
  height="${Number(视口高度.toFixed(2))}"
  viewBox="${viewBox值}"
  preserveAspectRatio="${属性值}"
>
</svg>`;
  preserveAspectRatio代码.innerHTML = Prism.highlight(代码文本, Prism.languages.markup, "markup");
}

function 取消preserveAspectRatio动画() {
  cancelAnimationFrame(preserveAspectRatio参数动画);
}

function 启动preserveAspectRatio过渡(重置参数 = false, 匹配比例 = false, 关联参考 = "高度") {
  取消preserveAspectRatio动画();

  const 开始时间 = performance.now();
  const 初始视口尺寸 = [
    Number(preserveAspectRatio图形.getAttribute("width")),
    Number(preserveAspectRatio图形.getAttribute("height")),
  ];
  const 初始映射 = [...preserveAspectRatio当前映射];
  const 初始参数 = preserveAspectRatio滑块组.map(({ 滑块 }) => Number(滑块.value));
  const 目标视口尺寸 = 获取preserveAspectRatio视口尺寸();
  配置preserveAspectRatio滑块();
  let 目标参数 = 重置参数
    ? preserveAspectRatio滑块组.map(({ 滑块 }) => Number(滑块.defaultValue))
    : [...初始参数];
  if (preserveAspectRatio关联.checked && (重置参数 || 匹配比例)) {
    目标参数 = 匹配preserveAspectRatio尺寸(目标参数, 重置参数 ? "宽度" : 关联参考, 目标视口尺寸);
  }
  const 目标映射 = 计算preserveAspectRatio映射(目标视口尺寸, 目标参数, 获取preserveAspectRatio属性值());

  function 执行动画(当前时间) {
    const 进度 = Math.min((当前时间 - 开始时间) / 250, 1);
    const 当前视口尺寸 = 初始视口尺寸.map((初始值, 索引) => 初始值 + (目标视口尺寸[索引] - 初始值) * 进度);
    const 当前映射 = 初始映射.map((初始值, 索引) => 初始值 + (目标映射[索引] - 初始值) * 进度);

    preserveAspectRatio滑块组.forEach(({ 滑块 }, 索引) => {
      滑块.value = 初始参数[索引] + (目标参数[索引] - 初始参数[索引]) * 进度;
    });
    更新preserveAspectRatio(当前视口尺寸, 当前映射);

    if (进度 < 1) {
      preserveAspectRatio参数动画 = requestAnimationFrame(执行动画);
    } else {
      更新preserveAspectRatio(目标视口尺寸);
    }
  }

  preserveAspectRatio参数动画 = requestAnimationFrame(执行动画);
}

preserveAspectRatio视口按钮组.forEach((按钮) => {
  按钮.addEventListener("click", () => {
    preserveAspectRatio当前视口 = 按钮.dataset.preserveViewport;
    启动preserveAspectRatio过渡(false, true);
  });
});
preserveAspectRatio模式按钮组.forEach((按钮) => {
  按钮.addEventListener("click", () => {
    preserveAspectRatio当前模式 = 按钮.dataset.preserveMode;
    启动preserveAspectRatio过渡();
  });
});
preserveAspectRatio对齐按钮组.forEach((按钮) => {
  按钮.addEventListener("click", () => {
    preserveAspectRatio当前对齐 = 按钮.dataset.preserveAlign;
    启动preserveAspectRatio过渡();
  });
});
preserveAspectRatio滑块组.forEach(({ 滑块 }) => {
  滑块.addEventListener("input", () => {
    取消preserveAspectRatio动画();
    if (
      preserveAspectRatio关联.checked &&
      (滑块 === preserveAspectRatio宽度滑块 || 滑块 === preserveAspectRatio高度滑块)
    ) {
      const 参数 = preserveAspectRatio滑块组.map(({ 滑块: 当前滑块 }) => Number(当前滑块.value));
      const 关联参考 = 滑块 === preserveAspectRatio宽度滑块 ? "宽度" : "高度";
      const [, , 宽度, 高度] = 匹配preserveAspectRatio尺寸(参数, 关联参考);
      preserveAspectRatio宽度滑块.value = 宽度;
      preserveAspectRatio高度滑块.value = 高度;
    }
    更新preserveAspectRatio();
  });
});
preserveAspectRatio图形.addEventListener("pointerdown", (事件) => {
  if (事件.button !== 0 || !事件.isPrimary) return;

  取消preserveAspectRatio动画();
  更新preserveAspectRatio();
  const 屏幕坐标转换矩阵 = preserveAspectRatio图形.getScreenCTM();
  if (!屏幕坐标转换矩阵) return;

  const 坐标转换矩阵 = 屏幕坐标转换矩阵.inverse();
  const 起点 = preserveAspectRatio图形.createSVGPoint();
  起点.x = 事件.clientX;
  起点.y = 事件.clientY;
  preserveAspectRatio拖拽状态 = {
    指针编号: 事件.pointerId,
    起点: 起点.matrixTransform(坐标转换矩阵),
    指针位置: { x: 事件.clientX, y: 事件.clientY },
    坐标转换矩阵,
    拖拽方向: null,
    Shift已按下: 事件.shiftKey,
    最小X: Number(preserveAspectRatio滑块组[0].滑块.value),
    最小Y: Number(preserveAspectRatio滑块组[1].滑块.value),
  };
  preserveAspectRatio图形.setPointerCapture(事件.pointerId);
  preserveAspectRatio图形.classList.add("坐标轴拖拽中");
  事件.preventDefault();
});

function 更新preserveAspectRatio拖拽位置(按住Shift) {
  if (!preserveAspectRatio拖拽状态) return;

  const 当前点 = preserveAspectRatio图形.createSVGPoint();
  当前点.x = preserveAspectRatio拖拽状态.指针位置.x;
  当前点.y = preserveAspectRatio拖拽状态.指针位置.y;
  const 当前坐标 = 当前点.matrixTransform(preserveAspectRatio拖拽状态.坐标转换矩阵);
  const 水平位移 = 当前坐标.x - preserveAspectRatio拖拽状态.起点.x;
  const 垂直位移 = 当前坐标.y - preserveAspectRatio拖拽状态.起点.y;
  if (!按住Shift) preserveAspectRatio拖拽状态.拖拽方向 = null;
  const 水平拖拽 = preserveAspectRatio拖拽状态.拖拽方向 === "水平";
  preserveAspectRatio滑块组[0].滑块.value =
    按住Shift && !水平拖拽 ? preserveAspectRatio拖拽状态.最小X : preserveAspectRatio拖拽状态.最小X - 水平位移;
  preserveAspectRatio滑块组[1].滑块.value =
    按住Shift && 水平拖拽 ? preserveAspectRatio拖拽状态.最小Y : preserveAspectRatio拖拽状态.最小Y - 垂直位移;
  更新preserveAspectRatio();
}

preserveAspectRatio图形.addEventListener("pointermove", (事件) => {
  if (!preserveAspectRatio拖拽状态 || 事件.pointerId !== preserveAspectRatio拖拽状态.指针编号) return;

  同步坐标轴Shift状态(
    preserveAspectRatio图形,
    preserveAspectRatio拖拽状态,
    preserveAspectRatio滑块组,
    事件.shiftKey,
  );
  const 水平移动 = 事件.clientX - preserveAspectRatio拖拽状态.指针位置.x;
  const 垂直移动 = 事件.clientY - preserveAspectRatio拖拽状态.指针位置.y;
  if (事件.shiftKey && !preserveAspectRatio拖拽状态.拖拽方向 && (水平移动 !== 0 || 垂直移动 !== 0)) {
    preserveAspectRatio拖拽状态.拖拽方向 = Math.abs(水平移动) >= Math.abs(垂直移动) ? "水平" : "垂直";
  }
  preserveAspectRatio拖拽状态.指针位置 = { x: 事件.clientX, y: 事件.clientY };
  更新preserveAspectRatio拖拽位置(事件.shiftKey);
});

function 结束preserveAspectRatio拖拽(事件) {
  if (!preserveAspectRatio拖拽状态 || 事件.pointerId !== preserveAspectRatio拖拽状态.指针编号) return;

  if (preserveAspectRatio图形.hasPointerCapture(事件.pointerId)) {
    preserveAspectRatio图形.releasePointerCapture(事件.pointerId);
  }
  preserveAspectRatio拖拽状态 = null;
  preserveAspectRatio图形.classList.remove("坐标轴拖拽中");
}

preserveAspectRatio图形.addEventListener("pointerup", 结束preserveAspectRatio拖拽);
preserveAspectRatio图形.addEventListener("pointercancel", 结束preserveAspectRatio拖拽);
preserveAspectRatio图形.addEventListener("lostpointercapture", 结束preserveAspectRatio拖拽);

function 切换坐标轴拖拽方向(事件) {
  if (事件.key !== "Shift") return;

  同步坐标轴Shift状态(viewBox图形, viewBox拖拽状态, viewBox滑块组, 事件.shiftKey);
  同步坐标轴Shift状态(
    preserveAspectRatio图形,
    preserveAspectRatio拖拽状态,
    preserveAspectRatio滑块组,
    事件.shiftKey,
  );
  更新viewBox拖拽位置(事件.shiftKey);
  更新preserveAspectRatio拖拽位置(事件.shiftKey);
}

window.addEventListener("keydown", 切换坐标轴拖拽方向);
window.addEventListener("keyup", 切换坐标轴拖拽方向);
preserveAspectRatio关联.addEventListener("change", () => {
  启动preserveAspectRatio过渡(false, true, "宽度");
});
preserveAspectRatio重置.addEventListener("click", () => {
  preserveAspectRatio当前模式 = "meet";
  preserveAspectRatio当前对齐 = "xMidYMid";
  preserveAspectRatio关联.checked = true;
  启动preserveAspectRatio过渡(true);
});
绘制preserveAspectRatio刻度();
配置preserveAspectRatio滑块(true, "宽度");
更新preserveAspectRatio();
