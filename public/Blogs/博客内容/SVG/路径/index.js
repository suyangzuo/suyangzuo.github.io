const SVG路径语法 = Prism.languages.extend("markup", {});
const SVG属性值语法 = SVG路径语法.tag.inside["attr-value"].inside;
SVG路径语法.tag.inside["attr-value"].inside = {
  "path-command": /[MmCcHhVvZzSsQqTtAaLl]/,
  "path-comma": /,/,
  "path-hash": /#/,
  "path-quote": /["]/,
  ...SVG属性值语法,
};

const 中英混合字体 = "'BitstromWera Nerd Font', 'JetBrainsMono Nerd Font', 'JetBrains Mono', 'Google Sans Code', ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', 'Roboto Mono', MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
const 等宽字体 = "'BitstromWera Nerd Font', 'JetBrainsMono Nerd Font', 'JetBrains Mono', 'Google Sans Code', ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', 'Roboto Mono', monospace"

function 标记SVG代码数字(代码元素) {
  const 遍历器 = document.createTreeWalker(代码元素, NodeFilter.SHOW_TEXT);
  const 文本节点组 = [];
  while (遍历器.nextNode()) {
    if (/\d/.test(遍历器.currentNode.nodeValue)) 文本节点组.push(遍历器.currentNode);
  }
  文本节点组.forEach((文本节点) => {
    const 片段 = document.createDocumentFragment();
    文本节点.nodeValue.split(/(\d+)/).forEach((文本) => {
      if (!文本) return;
      if (/^\d+$/.test(文本)) {
        const 数字元素 = document.createElement("span");
        数字元素.className = "code-number";
        数字元素.textContent = 文本;
        片段.append(数字元素);
      } else {
        片段.append(文本);
      }
    });
    文本节点.replaceWith(片段);
  });
}

class 原点演示 {
  constructor() {
    this.canvas = document.getElementById("cvs-原点");
    this.ctx = this.canvas.getContext("2d");
    this.调整画布 = this.调整画布.bind(this);

    this.调整画布();
    this.绑定事件();
  }

  调整画布() {
    if (!this.canvas.isConnected) {
      window.removeEventListener("resize", this.调整画布);
      this.尺寸观察器?.disconnect();
      return;
    }

    const 边界 = this.canvas.getBoundingClientRect();
    this.画布宽度 = Math.max(1, 边界.width);
    this.画布高度 = Math.max(1, 边界.height);
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.画布宽度 * dpr);
    this.canvas.height = Math.round(this.画布高度 * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.绘制();
  }

  绑定事件() {
    window.addEventListener("resize", this.调整画布);
    if (typeof ResizeObserver !== "undefined") {
      this.尺寸观察器 = new ResizeObserver(this.调整画布);
      this.尺寸观察器.observe(this.canvas);
    }
  }

  绘制坐标轴() {
    const 上下文 = this.ctx;
    const 原点x = 0;
    const 原点y = 0;
    const 终点x = this.画布宽度 - 1;
    const 终点y = this.画布高度 - 1;

    上下文.save();
    上下文.strokeStyle = "#484f58";
    上下文.fillStyle = "#8b949e";
    上下文.lineWidth = 1;
    上下文.font = "13px 'BitstromWera Nerd Font', 'JetBrainsMono Nerd Font', 'JetBrains Mono', 'Google Sans Code', ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', 'Roboto Mono', monospace";

    上下文.beginPath();
    上下文.moveTo(原点x + 0.5, 原点y + 0.5);
    上下文.lineTo(终点x, 原点y + 0.5);
    上下文.moveTo(原点x + 0.5, 原点y + 0.5);
    上下文.lineTo(原点x + 0.5, 终点y);
    上下文.stroke();

    for (let 坐标 = 50; 原点x + 坐标 <= 终点x; 坐标 += 50) {
      const x = 原点x + 坐标;
      const 整百刻度 = 坐标 % 100 === 0;
      上下文.beginPath();
      上下文.moveTo(x, 原点y);
      上下文.lineTo(x, 原点y + 5);
      上下文.stroke();
      上下文.textAlign = "center";
      上下文.textBaseline = "top";
      上下文.fillStyle = 整百刻度 ? "#abb4be" : "#6e7681";
      上下文.fillText(`${坐标}`, x, 原点y + 14);
    }

    for (let 坐标 = 50; 原点y + 坐标 <= 终点y; 坐标 += 50) {
      const y = 原点y + 坐标;
      const 整百刻度 = 坐标 % 100 === 0;
      上下文.beginPath();
      上下文.moveTo(原点x, y);
      上下文.lineTo(原点x + 5, y);
      上下文.stroke();
      上下文.textAlign = "left";
      上下文.textBaseline = "middle";
      上下文.fillStyle = 整百刻度 ? "#abb4be" : "#6e7681";
      上下文.fillText(`${坐标}`, 原点x + 14, y);
    }

    const 弧线尾端 = { x: 162, y: 112 };
    const 控制点 = { x: 104, y: 88 };
    const 箭头尖端 = { x: 6, y: 8 };
    上下文.beginPath();
    上下文.moveTo(弧线尾端.x, 弧线尾端.y);
    上下文.quadraticCurveTo(控制点.x, 控制点.y, 箭头尖端.x, 箭头尖端.y);
    上下文.strokeStyle = "gold";
    上下文.lineWidth = 1.5;
    上下文.stroke();

    const 箭头方向 = Math.atan2(箭头尖端.y - 控制点.y, 箭头尖端.x - 控制点.x);
    const 箭头长度 = 10;
    上下文.beginPath();
    上下文.moveTo(箭头尖端.x, 箭头尖端.y);
    上下文.lineTo(
      箭头尖端.x - 箭头长度 * Math.cos(箭头方向 - Math.PI / 6),
      箭头尖端.y - 箭头长度 * Math.sin(箭头方向 - Math.PI / 6),
    );
    上下文.moveTo(箭头尖端.x, 箭头尖端.y);
    上下文.lineTo(
      箭头尖端.x - 箭头长度 * Math.cos(箭头方向 + Math.PI / 6),
      箭头尖端.y - 箭头长度 * Math.sin(箭头方向 + Math.PI / 6),
    );
    上下文.stroke();
    上下文.restore();

    this.绘制原点文本(弧线尾端.x + 10, 弧线尾端.y);
  }

  绘制原点文本(x, y) {
    const 上下文 = this.ctx;
    const 片段组 = [
      { 文本: "原点", 颜色: "#f0f6fc", 后间距: 4 },
      { 文本: "(", 颜色: "#8b949e" },
      { 文本: "0", 颜色: "#79c0ff" },
      { 文本: ",", 颜色: "#d2a8ff", 后间距: 2 },
      { 文本: "0", 颜色: "#79c0ff" },
      { 文本: ")", 颜色: "#8b949e" },
    ];

    上下文.save();
    上下文.font = `16px ${中英混合字体}`;
    上下文.textAlign = "left";
    上下文.textBaseline = "middle";
    let 当前x = x;
    片段组.forEach((片段) => {
      上下文.fillStyle = 片段.颜色;
      上下文.fillText(片段.文本, 当前x, y);
      当前x += 上下文.measureText(片段.文本).width + (片段.后间距 || 0);
    });
    上下文.restore();
  }

  绘制空间文本() {
    const 上下文 = this.ctx;
    const 英文 = "SVG";
    const 中文 = "用户空间";
    const 间距 = 10;

    上下文.save();
    上下文.font = `56px ${中英混合字体}`;
    上下文.textAlign = "left";
    上下文.textBaseline = "middle";
    const 英文宽度 = 上下文.measureText(英文).width;
    const 中文宽度 = 上下文.measureText(中文).width;
    const 起始x = (this.画布宽度 - 英文宽度 - 间距 - 中文宽度) / 2;
    const 中心y = this.画布高度 / 2;
    上下文.fillStyle = "#79c0ff";
    上下文.fillText(英文, 起始x, 中心y + 25);
    上下文.fillStyle = "#3fb950";
    上下文.fillText(中文, 起始x + 英文宽度 + 间距, 中心y + 25);
    上下文.restore();
  }

  绘制() {
    if (!this.画布宽度 || !this.画布高度) return;
    this.ctx.clearRect(0, 0, this.画布宽度, this.画布高度);
    this.ctx.fillStyle = "#0d1117";
    this.ctx.fillRect(0, 0, this.画布宽度, this.画布高度);
    this.绘制坐标轴();
    this.绘制空间文本();
  }
}

new 原点演示();

class 坐标演示 {
  constructor() {
    this.canvas = document.getElementById("cvs-坐标");
    this.ctx = this.canvas.getContext("2d");
    this.拖拽索引 = -1;
    this.悬停索引 = -1;
    this.拖拽路径 = false;
    this.悬停路径 = false;
    this.辅助线类型 = "无";
    this.悬停辅助线类型 = null;
    this.点组 = null;
    this.调整画布 = this.调整画布.bind(this);

    this.调整画布();
    this.绑定事件();
  }

  调整画布() {
    if (!this.canvas.isConnected) {
      window.removeEventListener("resize", this.调整画布);
      this.尺寸观察器?.disconnect();
      return;
    }

    const 旧宽度 = this.画布宽度;
    const 旧高度 = this.画布高度;
    const 边界 = this.canvas.getBoundingClientRect();
    this.画布宽度 = Math.max(1, 边界.width);
    this.画布高度 = Math.max(1, 边界.height);
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.画布宽度 * dpr);
    this.canvas.height = Math.round(this.画布高度 * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.点组 && 旧宽度 && 旧高度) {
      const 水平比例 = this.画布宽度 / 旧宽度;
      const 垂直比例 = this.画布高度 / 旧高度;
      this.点组.forEach((点) => {
        点.x = Math.round(点.x * 水平比例);
        点.y = Math.round(点.y * 垂直比例);
      });
    } else {
      this.点组 = [
        { x: Math.round(this.画布宽度 * 0.2), y: Math.round(this.画布高度 * 0.3) },
        { x: Math.round(this.画布宽度 * 0.5), y: Math.round(this.画布高度 * 0.58) },
        { x: Math.round(this.画布宽度 * 0.8), y: Math.round(this.画布高度 * 0.36) },
      ];
    }
    this.更新辅助线控件布局();
    this.绘制();
  }

  绑定事件() {
    this.canvas.addEventListener("pointerdown", (事件) => this.处理指针按下(事件));
    this.canvas.addEventListener("pointermove", (事件) => this.处理指针移动(事件));
    this.canvas.addEventListener("pointerup", (事件) => this.处理指针抬起(事件));
    this.canvas.addEventListener("pointercancel", () => this.处理指针取消());
    this.canvas.addEventListener("pointerleave", () => this.处理指针离开());
    window.addEventListener("resize", this.调整画布);
    if (typeof ResizeObserver !== "undefined") {
      this.尺寸观察器 = new ResizeObserver(this.调整画布);
      this.尺寸观察器.observe(this.canvas);
    }
  }

  更新辅助线控件布局() {
    const 标题间距 = 10;
    this.ctx.save();
    this.ctx.font = `13px ${中英混合字体}`;
    const 标题宽度 = this.ctx.measureText("辅助线").width;
    const 按钮配置组 = ["无", "绝对", "相对"].map((类型) => ({
      类型,
      宽度: this.ctx.measureText(类型).width + 24,
    }));
    this.ctx.restore();
    const 控件宽度 = 标题宽度 + 标题间距 + 按钮配置组.reduce((宽度, 按钮) => 宽度 + 按钮.宽度, 0);
    const x = Math.max(4, this.画布宽度 - 控件宽度 - 16);
    const y = Math.max(4, this.画布高度 - 24 - 16);
    this.辅助线控件 = { x, y };
    let 按钮x = x + 标题宽度 + 标题间距;
    this.辅助线按钮组 = 按钮配置组.map((按钮) => {
      const 布局 = { ...按钮, x: 按钮x, y, 高度: 24 };
      按钮x += 按钮.宽度;
      return 布局;
    });
  }

  获取辅助线按钮(x, y) {
    return this.辅助线按钮组?.find(
      (按钮) => x >= 按钮.x && x <= 按钮.x + 按钮.宽度 && y >= 按钮.y && y <= 按钮.y + 按钮.高度,
    );
  }

  获取指针位置(事件) {
    const 边界 = this.canvas.getBoundingClientRect();
    return {
      x: ((事件.clientX - 边界.left) * this.画布宽度) / 边界.width,
      y: ((事件.clientY - 边界.top) * this.画布高度) / 边界.height,
    };
  }

  限制数值(数值, 最小值, 最大值) {
    return Math.max(最小值, Math.min(最大值, 数值));
  }

  获取点索引(x, y) {
    for (let 索引 = this.点组.length - 1; 索引 >= 0; 索引 -= 1) {
      const 点 = this.点组[索引];
      if (Math.hypot(x - 点.x, y - 点.y) <= 13) return 索引;
    }
    return -1;
  }

  获取吸附坐标(x, y, 拖拽索引) {
    const 结果 = { x, y };
    let 最近水平距离 = 6;
    let 最近垂直距离 = 6;
    this.点组.forEach((其它点, 索引) => {
      if (索引 === 拖拽索引) return;
      const 水平距离 = Math.abs(x - 其它点.x);
      const 垂直距离 = Math.abs(y - 其它点.y);
      if (水平距离 <= 5 && 水平距离 < 最近水平距离) {
        结果.x = 其它点.x;
        最近水平距离 = 水平距离;
      }
      if (垂直距离 <= 5 && 垂直距离 < 最近垂直距离) {
        结果.y = 其它点.y;
        最近垂直距离 = 垂直距离;
      }
    });
    return 结果;
  }

  获取点到线段距离(x, y, 起点, 终点) {
    const 水平差 = 终点.x - 起点.x;
    const 垂直差 = 终点.y - 起点.y;
    const 长度平方 = 水平差 * 水平差 + 垂直差 * 垂直差;
    const 比例 = 长度平方 === 0 ? 0 : this.限制数值(((x - 起点.x) * 水平差 + (y - 起点.y) * 垂直差) / 长度平方, 0, 1);
    return Math.hypot(x - (起点.x + 水平差 * 比例), y - (起点.y + 垂直差 * 比例));
  }

  是否在线条上(x, y) {
    for (let 索引 = 1; 索引 < this.点组.length; 索引 += 1) {
      if (this.获取点到线段距离(x, y, this.点组[索引 - 1], this.点组[索引]) <= 8) return true;
    }
    return false;
  }

  处理指针按下(事件) {
    if (事件.pointerType === "mouse" && 事件.button !== 0) return;
    const { x, y } = this.获取指针位置(事件);
    const 辅助线按钮 = this.获取辅助线按钮(x, y);
    if (辅助线按钮) {
      事件.preventDefault();
      this.辅助线类型 = 辅助线按钮.类型;
      this.绘制();
      return;
    }
    this.悬停辅助线类型 = null;
    const 索引 = this.获取点索引(x, y);
    const 拖拽路径 = 索引 < 0 && this.是否在线条上(x, y);
    if (索引 < 0 && !拖拽路径) return;

    事件.preventDefault();
    this.canvas.setPointerCapture(事件.pointerId);
    this.canvas.style.cursor = "grabbing";
    if (索引 >= 0) {
      const 点 = this.点组[索引];
      this.拖拽索引 = 索引;
      this.悬停索引 = 索引;
      this.拖拽路径 = false;
      this.悬停路径 = false;
      this.拖拽偏移 = { x: 点.x - x, y: 点.y - y };
    } else {
      this.拖拽路径 = true;
      this.悬停路径 = true;
      this.拖拽起点 = { x, y };
      this.拖拽前点组 = this.点组.map((点) => ({ ...点 }));
    }
    this.绘制();
  }

  处理指针移动(事件) {
    const { x, y } = this.获取指针位置(事件);
    if (this.拖拽索引 >= 0) {
      const 点 = this.点组[this.拖拽索引];
      const x坐标 = this.限制数值(x + this.拖拽偏移.x, 0, this.画布宽度);
      const y坐标 = this.限制数值(y + this.拖拽偏移.y, 0, this.画布高度);
      const 吸附坐标 = this.获取吸附坐标(x坐标, y坐标, this.拖拽索引);
      点.x = Math.round(吸附坐标.x);
      点.y = Math.round(吸附坐标.y);
      this.绘制();
      return;
    }
    if (this.拖拽路径) {
      const 最小x = Math.min(...this.拖拽前点组.map((点) => 点.x));
      const 最大x = Math.max(...this.拖拽前点组.map((点) => 点.x));
      const 最小y = Math.min(...this.拖拽前点组.map((点) => 点.y));
      const 最大y = Math.max(...this.拖拽前点组.map((点) => 点.y));
      const 偏移x = Math.round(this.限制数值(x - this.拖拽起点.x, -最小x, this.画布宽度 - 最大x));
      const 偏移y = Math.round(this.限制数值(y - this.拖拽起点.y, -最小y, this.画布高度 - 最大y));
      this.点组.forEach((点, 索引) => {
        点.x = this.拖拽前点组[索引].x + 偏移x;
        点.y = this.拖拽前点组[索引].y + 偏移y;
      });
      this.绘制();
      return;
    }

    const 辅助线按钮 = this.获取辅助线按钮(x, y);
    const 悬停辅助线类型 = 辅助线按钮?.类型 || null;
    const 辅助线悬停变化 = 悬停辅助线类型 !== this.悬停辅助线类型;
    this.悬停辅助线类型 = 悬停辅助线类型;
    if (辅助线按钮) {
      this.悬停索引 = -1;
      this.悬停路径 = false;
      this.canvas.style.cursor = "pointer";
      if (辅助线悬停变化) this.绘制();
      return;
    }

    const 悬停索引 = this.获取点索引(x, y);
    const 悬停路径 = 悬停索引 < 0 && this.是否在线条上(x, y);
    this.canvas.style.cursor = 悬停索引 >= 0 || 悬停路径 ? "grab" : 'url("/Images/Common/鼠标-默认.cur"), auto';
    if (悬停索引 !== this.悬停索引 || 悬停路径 !== this.悬停路径 || 辅助线悬停变化) {
      this.悬停索引 = 悬停索引;
      this.悬停路径 = 悬停路径;
      this.绘制();
    }
  }

  处理指针抬起(事件) {
    if (this.canvas.hasPointerCapture(事件.pointerId)) {
      this.canvas.releasePointerCapture(事件.pointerId);
    }
    this.拖拽索引 = -1;
    this.拖拽路径 = false;
    const { x, y } = this.获取指针位置(事件);
    const 辅助线按钮 = this.获取辅助线按钮(x, y);
    this.canvas.style.cursor = 辅助线按钮
      ? "pointer"
      : this.悬停索引 >= 0 || this.悬停路径
        ? "grab"
        : 'url("/Images/Common/鼠标-默认.cur"), auto';
    this.绘制();
  }

  处理指针取消() {
    this.拖拽索引 = -1;
    this.悬停索引 = -1;
    this.拖拽路径 = false;
    this.悬停路径 = false;
    this.悬停辅助线类型 = null;
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    this.绘制();
  }

  处理指针离开() {
    if (this.拖拽索引 >= 0 || this.拖拽路径) return;
    this.悬停索引 = -1;
    this.悬停路径 = false;
    this.悬停辅助线类型 = null;
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    this.绘制();
  }

  绘制坐标轴() {
    const 上下文 = this.ctx;
    const 终点x = this.画布宽度 - 1;
    const 终点y = this.画布高度 - 1;

    上下文.save();
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.font = "13px 'BitstromWera Nerd Font', 'JetBrainsMono Nerd Font', 'JetBrains Mono', 'Google Sans Code', ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', 'Roboto Mono', monospace";
    上下文.beginPath();
    上下文.moveTo(0.5, 0.5);
    上下文.lineTo(终点x, 0.5);
    上下文.moveTo(0.5, 0.5);
    上下文.lineTo(0.5, 终点y);
    上下文.stroke();

    for (let x = 50; x <= 终点x; x += 50) {
      上下文.beginPath();
      上下文.moveTo(x, 0);
      上下文.lineTo(x, 5);
      上下文.stroke();
      上下文.textAlign = "center";
      上下文.textBaseline = "top";
      上下文.fillStyle = x % 100 === 0 ? "#abb4be" : "#6e7681";
      上下文.fillText(`${x}`, x, 14);
    }

    for (let y = 50; y <= 终点y; y += 50) {
      上下文.beginPath();
      上下文.moveTo(0, y);
      上下文.lineTo(5, y);
      上下文.stroke();
      上下文.textAlign = "left";
      上下文.textBaseline = "middle";
      上下文.fillStyle = y % 100 === 0 ? "#abb4be" : "#6e7681";
      上下文.fillText(`${y}`, 14, y);
    }
    上下文.restore();
  }

  获取相对坐标(索引) {
    const 点 = this.点组[索引];
    if (索引 === 0) return { ...点 };
    const 前一点 = this.点组[索引 - 1];
    return { x: 点.x - 前一点.x, y: 点.y - 前一点.y };
  }

  创建坐标行(名称, 坐标) {
    const 坐标宽度 = this.ctx.measureText("0") * 4;
    return [
      { 文本: 名称, 颜色: "#f0f6fc" },
      { 文本: "：", 颜色: "#d2a8ff" },
      { 文本: `${坐标.x}`, 颜色: "#79c0ff", 宽度: 坐标宽度, 右对齐: true },
      { 文本: ",", 颜色: "gray", 后间距: 2 },
      { 文本: `${坐标.y}`, 颜色: "#79c0ff", 宽度: 坐标宽度, 右对齐: true },
    ];
  }

  测量文本行(片段组) {
    return 片段组.reduce(
      (宽度, 片段) => 宽度 + (片段.宽度 || this.ctx.measureText(片段.文本).width) + (片段.后间距 || 0),
      0,
    );
  }

  绘制文本行(片段组, 起始x, y) {
    const 上下文 = this.ctx;
    let 当前x = 起始x;
    片段组.forEach((片段) => {
      const 片段宽度 = 片段.宽度 || 上下文.measureText(片段.文本).width;
      上下文.fillStyle = 片段.颜色;
      上下文.textAlign = 片段.右对齐 ? "right" : "left";
      上下文.fillText(片段.文本, 片段.右对齐 ? 当前x + 片段宽度 : 当前x, y);
      当前x += 片段宽度 + (片段.后间距 || 0);
    });
  }

  绘制点标签(点, 索引) {
    const 上下文 = this.ctx;
    const 行高 = 20;
    上下文.save();
    上下文.font = `14px ${中英混合字体}`;
    const 文本行组 = [this.创建坐标行("绝对", 点), this.创建坐标行("相对", this.获取相对坐标(索引))];

    上下文.textAlign = "left";
    上下文.textBaseline = "top";
    const 标签宽度 = Math.max(...文本行组.map((行) => this.测量文本行(行)));
    const 起始x = this.限制数值(点.x - 标签宽度 / 2, 4, Math.max(4, this.画布宽度 - 标签宽度 - 4));
    const 上方文本起始y = 点.y - 12 - 行高 * 文本行组.length;
    const 文本起始y = 上方文本起始y < 0 ? 点.y + 20 : 上方文本起始y;

    文本行组.forEach((行, 行索引) => this.绘制文本行(行, 起始x, 文本起始y + 行索引 * 行高));
    上下文.restore();
  }

  绘制辅助线() {
    if (this.拖拽索引 < 0 || this.辅助线类型 === "无") return;
    const 点 = this.点组[this.拖拽索引];
    const 上下文 = this.ctx;
    上下文.save();
    上下文.beginPath();
    if (this.辅助线类型 === "绝对" || this.拖拽索引 === 0) {
      上下文.moveTo(点.x, 0);
      上下文.lineTo(点.x, 点.y);
      上下文.moveTo(0, 点.y);
      上下文.lineTo(点.x, 点.y);
    } else {
      const 基准点 = this.拖拽索引 === 0 ? { x: 0, y: 0 } : this.点组[this.拖拽索引 - 1];
      上下文.moveTo(基准点.x, 基准点.y);
      上下文.lineTo(点.x, 基准点.y);
      上下文.lineTo(点.x, 点.y);
    }
    上下文.strokeStyle = "#bcd";
    上下文.lineWidth = 1;
    上下文.setLineDash([5, 4]);
    上下文.stroke();
    上下文.setLineDash([]);
    上下文.restore();
  }

  绘制辅助线控件() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.font = `13px ${中英混合字体}`;
    上下文.textBaseline = "middle";
    上下文.textAlign = "left";
    上下文.fillStyle = "#abb4be";
    上下文.fillText("辅助线", this.辅助线控件.x, this.辅助线控件.y + 12.5);

    const 普通按钮 = this.辅助线按钮组.filter(
      (按钮) => 按钮.类型 !== this.辅助线类型 && 按钮.类型 !== this.悬停辅助线类型,
    );
    const 选中按钮 = this.辅助线按钮组.filter(
      (按钮) => 按钮.类型 === this.辅助线类型 && 按钮.类型 !== this.悬停辅助线类型,
    );
    const 悬停按钮 = this.辅助线按钮组.filter((按钮) => 按钮.类型 === this.悬停辅助线类型);
    [...普通按钮, ...选中按钮, ...悬停按钮].forEach((按钮) => {
      const 索引 = this.辅助线按钮组.indexOf(按钮);
      const 选中 = this.辅助线类型 === 按钮.类型;
      const 悬停 = this.悬停辅助线类型 === 按钮.类型;
      const 圆角 = 索引 === 0 ? [4, 0, 0, 4] : 索引 === 2 ? [0, 4, 4, 0] : 0;
      上下文.beginPath();
      上下文.roundRect(按钮.x, 按钮.y, 按钮.宽度, 按钮.高度, 圆角);
      上下文.fillStyle = 选中 ? "#21364d" : "#161b22";
      上下文.fill();
      上下文.strokeStyle = 选中 ? "#79c0ff" : 悬停 ? "#888" : "#30363d";
      上下文.lineWidth = 1;
      上下文.stroke();
      上下文.fillStyle = 选中 ? "#f0f6fc" : "#abb4be";
      上下文.textAlign = "center";
      上下文.fillText(按钮.类型, 按钮.x + 按钮.宽度 / 2, 按钮.y + 按钮.高度 / 2 + 1.5);
    });
    上下文.restore();
  }

  绘制路径() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.beginPath();
    this.点组.forEach((点, 索引) => {
      if (索引 === 0) 上下文.moveTo(点.x, 点.y);
      else 上下文.lineTo(点.x, 点.y);
    });
    const 激活 = this.拖拽路径 || this.悬停路径;
    上下文.strokeStyle = 激活 ? "gray" : "#444";
    上下文.lineWidth = 激活 ? 2 : 1;
    上下文.lineCap = "round";
    上下文.lineJoin = "round";
    上下文.stroke();
    上下文.restore();
  }

  绘制点() {
    const 上下文 = this.ctx;
    this.点组.forEach((点, 索引) => {
      const 激活 = 索引 === this.拖拽索引 || 索引 === this.悬停索引;
      上下文.save();
      if (激活) {
        上下文.beginPath();
        上下文.arc(点.x, 点.y, 10, 0, Math.PI * 2);
        上下文.strokeStyle = "yellowgreen";
        上下文.lineWidth = 1;
        上下文.stroke();
      }
      上下文.beginPath();
      上下文.arc(点.x, 点.y, 激活 ? 6 : 5, 0, Math.PI * 2);
      上下文.fillStyle = "#0d1117";
      上下文.fill();
      上下文.strokeStyle = 激活 ? "gold" : "darkgoldenrod";
      上下文.lineWidth = 激活 ? 2 : 1;
      上下文.stroke();
      上下文.restore();
    });
  }

  更新SVG代码() {
    const 代码元素 = document.getElementById("代码-坐标");
    if (!代码元素) return;
    const 绝对命令 = this.点组.map((点, 索引) => `${索引 === 0 ? "M" : "L"}${点.x},${点.y}`).join(" ");
    const 相对命令 = this.点组
      .map((点, 索引) => {
        const 坐标 = this.获取相对坐标(索引);
        return `${索引 === 0 ? "m" : "l"}${坐标.x},${坐标.y}`;
      })
      .join(" ");
    const 代码文本 = `<svg>\n  <!-- 绝对坐标 🡓 -->\n  <path d="${绝对命令}" />\n  <!-- 相对坐标 🡓 -->\n  <path d="${相对命令}" />\n</svg>`;
    if (代码元素.textContent === 代码文本 && 代码元素.querySelector(".token.path-command")) return;
    const 高亮代码 = () => {
      代码元素.innerHTML = Prism.highlight(代码文本, SVG路径语法, "svg");
      标记SVG代码数字(代码元素);
    };
    高亮代码();
    cancelAnimationFrame(this.高亮帧);
    this.高亮帧 = requestAnimationFrame(高亮代码);
  }

  绘制() {
    if (!this.画布宽度 || !this.画布高度) return;
    this.ctx.clearRect(0, 0, this.画布宽度, this.画布高度);
    this.ctx.fillStyle = "#0d1117";
    this.ctx.fillRect(0, 0, this.画布宽度, this.画布高度);
    this.绘制坐标轴();
    this.绘制辅助线();
    this.绘制路径();
    this.点组.forEach((点, 索引) => this.绘制点标签(点, 索引));
    this.绘制点();
    this.绘制辅助线控件();
    this.更新SVG代码();
  }
}

new 坐标演示();
