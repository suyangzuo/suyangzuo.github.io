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
绘制viewBox刻度();
更新viewBox();
