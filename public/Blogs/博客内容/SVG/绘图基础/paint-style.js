const SVG属性值语法 = {
  "path-hash": /#/,
  "path-quote": /["]/,
  punctuation: /["]/,
};

const SVG路径属性值语法 = {
  "path-command": /[MmCcHhVvZzSsQqTtAaLl]/,
  "path-comma": /,/,
  ...SVG属性值语法,
};

const SVG属性行语法 = {
  comment: /<!--[\s\S]*?-->/,
  "attr-name": /\b[\w-]+(?==)/,
  "attr-value": {
    pattern: /"[^"]*"/,
    inside: SVG属性值语法,
  },
  "attr-equals": /=/,
};

const SVG路径属性行语法 = {
  ...SVG属性行语法,
  "attr-value": {
    pattern: /"[^"]*"/,
    inside: SVG路径属性值语法,
  },
};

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

function 更新SVG代码(类型, 属性组) {
  const 代码元素 = document.getElementById(`代码-${类型}`);
  if (!代码元素) return;
  const 代码文本 = 类型 === "线头" || 类型 === "拐角"
    ? `<svg>\n${属性组
        .map(([属性, 值, 注释]) => `  <!-- ${注释} -->\n  ${属性}="${值}"`)
        .join("\n")}\n</svg>`
    : `<svg>\n${属性组
        .map(([属性, 值, 注释]) => `  ${属性}="${值}"  <!-- ${注释} -->`)
        .join("\n")}\n</svg>`;
  if (代码元素.textContent === 代码文本) return;
  代码元素.innerHTML = 代码文本
    .split("\n")
    .map((行) =>
      行.startsWith("  ")
        ? Prism.highlight(行, /^\s*d\s*=/.test(行) ? SVG路径属性行语法 : SVG属性行语法, "svg属性")
        : Prism.highlight(行, Prism.languages.svg || Prism.languages.markup, "svg"),
    )
    .join("\n");
  标记SVG代码数字(代码元素);
}

function 格式化不透明度(值) {
  return parseFloat(Number(值).toFixed(2)).toString();
}

function 十六进制转RGB(十六进制) {
  const 数值 = parseInt(十六进制.slice(1), 16);
  return [(数值 >> 16) & 255, (数值 >> 8) & 255, 数值 & 255];
}

function 绘制棋盘格(上下文, x, y, 宽度, 高度, 格 = 6) {
  for (let 行 = 0; 行 < Math.ceil(高度 / 格); 行 += 1) {
    for (let 列 = 0; 列 < Math.ceil(宽度 / 格); 列 += 1) {
      上下文.fillStyle = (行 + 列) % 2 === 0 ? "#ffffff" : "#999999";
      上下文.fillRect(x + 列 * 格, y + 行 * 格, Math.min(格, 宽度 - 列 * 格), Math.min(格, 高度 - 行 * 格));
    }
  }
}

class 描边演示 {
  constructor() {
    this.canvas = document.getElementById("cvs-描边");
    this.ctx = this.canvas.getContext("2d");
    this.描边宽度 = 4;
    this.描边颜色 = "#3f675f";
    this.描边不透明度 = 1;
    this.显示原始路径 = false;
    this.拾色器打开 = false;
    this.拖拽目标 = null;
    this.悬停目标 = null;
    this.颜色 = this.十六进制转HSV(this.描边颜色);
    this.调整画布 = this.调整画布.bind(this);

    this.调整画布();
    this.绑定事件();
    this.绘制();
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
    this.更新控件布局();
    this.绘制();
  }

  更新控件布局() {
    const 边距 = this.画布宽度 < 500 ? 12 : 20;
    const 间距 = this.画布宽度 < 500 ? 12 : 24;
    const 可用宽度 = Math.max(1, this.画布宽度 - 边距 * 2 - 间距 * 2);
    const 路径按钮宽度 = 80;
    const 颜色按钮宽度 = Math.min(170, Math.max(106, 可用宽度 * 0.32));
    const 滑块宽度 = Math.min(230, 可用宽度 - 路径按钮宽度 - 颜色按钮宽度);

    this.滑块 = {
      x: 边距,
      y: 42,
      宽度: 滑块宽度,
      高度: 24,
      thumb宽度: 8,
      最小值: 0,
      最大值: 50,
    };
    this.颜色按钮 = {
      x: this.画布宽度 - 边距 - 颜色按钮宽度,
      y: 42,
      宽度: 颜色按钮宽度,
      高度: 24,
    };
    const 滑块与颜色按钮间距 = this.颜色按钮.x - (this.滑块.x + this.滑块.宽度);
    this.路径按钮 = {
      x: this.滑块.x + this.滑块.宽度 + (滑块与颜色按钮间距 - 路径按钮宽度) / 2,
      y: 36,
      宽度: 路径按钮宽度,
      高度: 32,
    };

    const 拾色器宽度 = Math.min(230, this.画布宽度 - 边距 * 2);
    const 拾色器x = this.限制数值(
      this.颜色按钮.x + this.颜色按钮.宽度 - 拾色器宽度,
      边距,
      this.画布宽度 - 边距 - 拾色器宽度,
    );
    this.拾色器 = { x: 拾色器x, y: 76, 宽度: 拾色器宽度, 高度: 196 };
    this.色域 = {
      x: 拾色器x + 12,
      y: 88,
      宽度: 拾色器宽度 - 24,
      高度: 100,
    };
    this.明度条 = {
      x: 拾色器x + 12,
      y: 202,
      宽度: 拾色器宽度 - 24,
      高度: 12,
    };
    this.不透明度条 = { x: 拾色器x + 12, y: 224, 宽度: 拾色器宽度 - 24, 高度: 12 };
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

  包含坐标(区域, x, y, 扩展 = 0) {
    return (
      x >= 区域.x - 扩展 &&
      x <= 区域.x + 区域.宽度 + 扩展 &&
      y >= 区域.y - 扩展 &&
      y <= 区域.y + 区域.高度 + 扩展
    );
  }

  获取悬停目标(x, y) {
    if (this.拾色器打开 && this.包含坐标(this.色域, x, y)) return "色域";
    if (this.拾色器打开 && this.包含坐标(this.明度条, x, y, 5)) return "明度";
    if (this.拾色器打开 && this.包含坐标(this.不透明度条, x, y, 5)) return "不透明度";
    if (this.包含坐标(this.路径按钮, x, y, 4)) return "原始路径";
    if (this.包含坐标(this.颜色按钮, x, y, 4)) return "颜色按钮";
    if (this.包含坐标(this.滑块, x, y, 5)) return "描边宽度";
    return null;
  }

  处理指针按下(事件) {
    const { x, y } = this.获取指针位置(事件);

    if (this.包含坐标(this.颜色按钮, x, y, 4)) {
      this.拾色器打开 = !this.拾色器打开;
      this.绘制();
      return;
    }

    if (this.包含坐标(this.路径按钮, x, y, 4)) {
      this.拾色器打开 = false;
      this.显示原始路径 = !this.显示原始路径;
      this.绘制();
      return;
    }

    if (this.拾色器打开 && this.包含坐标(this.色域, x, y)) {
      this.拖拽目标 = "色域";
      this.更新色域(x, y);
    } else if (this.拾色器打开 && this.包含坐标(this.明度条, x, y, 5)) {
      this.拖拽目标 = "明度";
      this.更新明度(x);
    } else if (this.拾色器打开 && this.包含坐标(this.不透明度条, x, y, 5)) {
      this.拖拽目标 = "不透明度";
      this.更新不透明度(x);
    } else if (this.拾色器打开 && this.包含坐标(this.拾色器, x, y)) {
      return;
    } else if (this.包含坐标(this.滑块, x, y, 5)) {
      this.拾色器打开 = false;
      this.拖拽目标 = "描边宽度";
      this.更新描边宽度(x);
    } else {
      this.拾色器打开 = false;
      this.绘制();
      return;
    }

    事件.preventDefault();
    this.canvas.setPointerCapture(事件.pointerId);
    this.绘制();
  }

  处理指针移动(事件) {
    const { x, y } = this.获取指针位置(事件);

    if (this.拖拽目标 === "描边宽度") {
      this.更新描边宽度(x);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "色域") {
      this.更新色域(x, y);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "明度") {
      this.更新明度(x);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "不透明度") {
      this.更新不透明度(x);
      this.绘制();
      return;
    }

    const 悬停目标 = this.获取悬停目标(x, y);
    if (悬停目标 !== this.悬停目标) {
      this.悬停目标 = 悬停目标;
      this.绘制();
    }
    if (悬停目标 === "描边宽度" || 悬停目标 === "明度" || 悬停目标 === "不透明度") {
      this.canvas.style.cursor = "ew-resize";
    } else if (悬停目标 === "色域") {
      this.canvas.style.cursor = "crosshair";
    } else if (悬停目标 === "颜色按钮" || 悬停目标 === "原始路径") {
      this.canvas.style.cursor = "pointer";
    } else {
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    }
  }

  处理指针抬起(事件) {
    if (this.canvas.hasPointerCapture(事件.pointerId)) {
      this.canvas.releasePointerCapture(事件.pointerId);
    }
    this.拖拽目标 = null;
    this.绘制();
  }

  处理指针取消() {
    this.拖拽目标 = null;
    this.悬停目标 = null;
    this.绘制();
  }

  处理指针离开() {
    if (this.拖拽目标 !== null) return;
    this.悬停目标 = null;
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    this.绘制();
  }

  更新描边宽度(x) {
    const 可移动宽度 = this.滑块.宽度 - this.滑块.thumb宽度;
    const 相对位置 = this.限制数值(x - this.滑块.x - this.滑块.thumb宽度 / 2, 0, 可移动宽度);
    this.描边宽度 = Math.round((相对位置 / 可移动宽度) * this.滑块.最大值);
  }

  更新色域(x, y) {
    this.颜色.h = this.限制数值((x - this.色域.x) / this.色域.宽度, 0, 1) * 360;
    this.颜色.s = this.限制数值((y - this.色域.y) / this.色域.高度, 0, 1);
    this.更新描边颜色();
  }

  更新明度(x) {
    this.颜色.v = this.限制数值((x - this.明度条.x) / this.明度条.宽度, 0, 1);
    this.更新描边颜色();
  }

  更新不透明度(x) {
    this.描边不透明度 = this.限制数值((x - this.不透明度条.x) / this.不透明度条.宽度, 0, 1);
  }

  更新描边颜色() {
    this.描边颜色 = this.HSV转十六进制(this.颜色.h, this.颜色.s, this.颜色.v);
  }

  十六进制转HSV(十六进制) {
    const [r, g, b] = [1, 3, 5].map((起始位置) => parseInt(十六进制.slice(起始位置, 起始位置 + 2), 16) / 255);
    const 最大值 = Math.max(r, g, b);
    const 最小值 = Math.min(r, g, b);
    const 差值 = 最大值 - 最小值;
    let h = 0;

    if (差值 !== 0) {
      if (最大值 === r) h = 60 * (((g - b) / 差值) % 6);
      else if (最大值 === g) h = 60 * ((b - r) / 差值 + 2);
      else h = 60 * ((r - g) / 差值 + 4);
    }
    if (h < 0) h += 360;

    return { h, s: 最大值 === 0 ? 0 : 差值 / 最大值, v: 最大值 };
  }

  HSV转十六进制(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let rgb;

    if (h < 60) rgb = [c, x, 0];
    else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c];
    else rgb = [c, 0, x];

    return `#${rgb
      .map((分量) =>
        Math.round((分量 + m) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`;
  }

  创建形状路径组() {
    const 控件区高度 = 84;
    const 底部区域高度 = 24;
    const 单元宽度 = this.画布宽度 / 4;
    const 可用高度 = Math.max(1, this.画布高度 - 控件区高度 - 底部区域高度);
    const 半径 = Math.max(8, Math.min(76, (单元宽度 - 56) / 2, 可用高度 * 0.25));
    const 中心y = this.画布高度 / 2;

    return ["正方形", "正圆", "正三角形", "叉叉"].map((名称, 索引) => {
      const 中心x = 单元宽度 * (索引 + 0.5);
      const 路径 = new Path2D();

      if (名称 === "正方形") {
        const 半边长 = 半径 * 0.78;
        路径.rect(中心x - 半边长, 中心y - 半边长, 半边长 * 2, 半边长 * 2);
      } else if (名称 === "正圆") {
        路径.arc(中心x, 中心y, 半径, 0, Math.PI * 2);
      } else if (名称 === "正三角形") {
        const 三角形中心y = 中心y + 半径 / 4;
        路径.moveTo(中心x, 三角形中心y - 半径);
        路径.lineTo(中心x + (Math.sqrt(3) / 2) * 半径, 三角形中心y + 半径 / 2);
        路径.lineTo(中心x - (Math.sqrt(3) / 2) * 半径, 三角形中心y + 半径 / 2);
        路径.closePath();
      } else {
        const 端点距离 = 半径 * 0.76;
        路径.moveTo(中心x - 端点距离, 中心y - 端点距离);
        路径.lineTo(中心x + 端点距离, 中心y + 端点距离);
        路径.moveTo(中心x + 端点距离, 中心y - 端点距离);
        路径.lineTo(中心x - 端点距离, 中心y + 端点距离);
      }

      return 路径;
    });
  }

  绘制双层描边(路径) {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.strokeStyle = this.描边颜色;
    上下文.globalAlpha = this.描边不透明度;
    if (this.描边宽度 > 0) {
      上下文.lineWidth = this.描边宽度;
      上下文.stroke(路径);
    }

    if (this.显示原始路径) {
      上下文.globalAlpha = 1;
      上下文.strokeStyle = "#f0f6fc";
      上下文.lineWidth = 1;
      上下文.stroke(路径);
    }
    上下文.restore();
  }

  绘制形状() {
    const 路径组 = this.创建形状路径组();
    路径组.forEach((路径) => this.绘制双层描边(路径));
  }

  绘制控件区() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.fillStyle = "#161b22";
    上下文.fillRect(0, 0, this.画布宽度, 84);
    上下文.strokeStyle = "#30363d";
    上下文.lineWidth = 1;
    上下文.beginPath();
    上下文.moveTo(0, 84.5);
    上下文.lineTo(this.画布宽度, 84.5);
    上下文.stroke();

    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textBaseline = "bottom";
    上下文.fillStyle = this.悬停目标 === "描边宽度" ? "#f0f6fc" : "#abb4be";
    上下文.textAlign = "left";
    上下文.fillText("描边宽度", this.滑块.x, 30);
    上下文.textAlign = "right";
    const 数值右侧 = this.滑块.x + this.滑块.宽度;
    const 单位宽度 = 上下文.measureText("px").width;
    上下文.fillStyle = "#8b949e";
    上下文.fillText("px", 数值右侧, 30);
    上下文.fillStyle = "#79c0ff";
    上下文.fillText(`${this.描边宽度}`, 数值右侧 - 单位宽度 - 2, 30);

    const 进度比例 = this.描边宽度 / this.滑块.最大值;
    const thumb中心x =
      this.滑块.x + this.滑块.thumb宽度 / 2 + 进度比例 * (this.滑块.宽度 - this.滑块.thumb宽度);
    上下文.beginPath();
    上下文.roundRect(this.滑块.x, this.滑块.y, this.滑块.宽度, this.滑块.高度, this.滑块.高度 / 2);
    上下文.fillStyle = "#30363d";
    上下文.fill();

    const 进度宽度 = 进度比例 * this.滑块.宽度;
    if (进度宽度 > 0) {
      上下文.save();
      上下文.beginPath();
      上下文.rect(this.滑块.x, this.滑块.y, 进度宽度, this.滑块.高度);
      上下文.clip();
      上下文.globalAlpha = 0.65;
      上下文.fillStyle = "#59a0df";
      上下文.beginPath();
      上下文.roundRect(this.滑块.x, this.滑块.y, this.滑块.宽度, this.滑块.高度, this.滑块.高度 / 2);
      上下文.fill();
      上下文.restore();
    }

    const 滑块激活 = this.悬停目标 === "描边宽度" || this.拖拽目标 === "描边宽度";
    上下文.beginPath();
    上下文.roundRect(
      thumb中心x - this.滑块.thumb宽度 / 2,
      this.滑块.y,
      this.滑块.thumb宽度,
      this.滑块.高度,
      2,
    );
    上下文.fillStyle = 滑块激活 ? "#ffffff" : "#c9d1d9";
    上下文.fill();

    const 路径按钮悬停 = this.悬停目标 === "原始路径";
    上下文.beginPath();
    上下文.roundRect(this.路径按钮.x, this.路径按钮.y, this.路径按钮.宽度, this.路径按钮.高度, 4);
    上下文.fillStyle = this.显示原始路径 ? "#3f675f" : "#30363d";
    上下文.fill();
    上下文.strokeStyle = 路径按钮悬停 ? "#f0f6fc" : this.显示原始路径 ? "#63c7b2" : "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();
    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textAlign = "center";
    上下文.textBaseline = "middle";
    上下文.fillStyle = this.显示原始路径 ? "#f0f6fc" : "#8b949e";
    上下文.fillText(
      "原始路径",
      this.路径按钮.x + this.路径按钮.宽度 / 2,
      this.路径按钮.y + this.路径按钮.高度 / 2 + 1.5,
    );

    上下文.textBaseline = "bottom";
    上下文.textAlign = "left";
    上下文.fillStyle = this.悬停目标 === "颜色按钮" ? "#f0f6fc" : "#abb4be";
    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.fillText("描边颜色", this.颜色按钮.x, 30);
    上下文.textAlign = "right";
    const 颜色文本 = this.描边颜色.toUpperCase();
    const 颜色数字 = 颜色文本.slice(1);
    const 颜色数字宽度 = 上下文.measureText(颜色数字).width;
    const 颜色文本右侧 = this.颜色按钮.x + this.颜色按钮.宽度;
    上下文.fillStyle = "#abb4be";
    上下文.fillText(颜色数字, 颜色文本右侧, 30);
    上下文.fillStyle = "#6e7681";
    上下文.fillText("#", 颜色文本右侧 - 颜色数字宽度, 30);

    上下文.beginPath();
    上下文.roundRect(
      this.颜色按钮.x,
      this.颜色按钮.y,
      this.颜色按钮.宽度,
      this.颜色按钮.高度,
      4,
    );
    上下文.fillStyle = this.描边颜色;
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "颜色按钮" || this.拾色器打开 ? "#f0f6fc" : "#6e7681";
    上下文.lineWidth = 1;
    上下文.stroke();
    上下文.restore();
  }

  绘制拾色器() {
    if (!this.拾色器打开) return;

    const 上下文 = this.ctx;
    const { h, s, v } = this.颜色;
    上下文.save();
    上下文.shadowColor = "#000a";
    上下文.shadowBlur = 16;
    上下文.shadowOffsetY = 6;
    上下文.beginPath();
    上下文.roundRect(this.拾色器.x, this.拾色器.y, this.拾色器.宽度, this.拾色器.高度, 8);
    上下文.fillStyle = "#1c2128";
    上下文.fill();
    上下文.shadowColor = "transparent";
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 色相渐变 = 上下文.createLinearGradient(this.色域.x, 0, this.色域.x + this.色域.宽度, 0);
    for (let 索引 = 0; 索引 <= 6; 索引 += 1) {
      色相渐变.addColorStop(索引 / 6, this.HSV转十六进制(索引 * 60, 1, v));
    }
    上下文.fillStyle = 色相渐变;
    上下文.fillRect(this.色域.x, this.色域.y, this.色域.宽度, this.色域.高度);

    const 灰度 = Math.round(v * 255);
    const 饱和度渐变 = 上下文.createLinearGradient(0, this.色域.y, 0, this.色域.y + this.色域.高度);
    饱和度渐变.addColorStop(0, `rgba(${灰度}, ${灰度}, ${灰度}, 1)`);
    饱和度渐变.addColorStop(1, `rgba(${灰度}, ${灰度}, ${灰度}, 0)`);
    上下文.fillStyle = 饱和度渐变;
    上下文.fillRect(this.色域.x, this.色域.y, this.色域.宽度, this.色域.高度);

    const 色域标记x = this.色域.x + (h / 360) * this.色域.宽度;
    const 色域标记y = this.色域.y + s * this.色域.高度;
    上下文.beginPath();
    上下文.arc(色域标记x, 色域标记y, 5, 0, Math.PI * 2);
    上下文.strokeStyle = "#000000";
    上下文.lineWidth = 4;
    上下文.stroke();
    上下文.strokeStyle = "#ffffff";
    上下文.lineWidth = 2;
    上下文.stroke();

    const 明度条 = this.明度条;
    const 明度渐变 = 上下文.createLinearGradient(明度条.x, 0, 明度条.x + 明度条.宽度, 0);
    明度渐变.addColorStop(0, "#000000");
    明度渐变.addColorStop(1, this.HSV转十六进制(h, s, 1));
    上下文.beginPath();
    上下文.roundRect(明度条.x, 明度条.y, 明度条.宽度, 明度条.高度, 明度条.高度 / 2);
    上下文.fillStyle = 明度渐变;
    上下文.fill();
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 明度thumb宽度 = 8;
    const 明度标记x = 明度条.x + 明度thumb宽度 / 2 + v * (明度条.宽度 - 明度thumb宽度);
    上下文.beginPath();
    上下文.roundRect(明度标记x - 明度thumb宽度 / 2, 明度条.y, 明度thumb宽度, 明度条.高度, 2);
    上下文.fillStyle = "#24292f";
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "明度" || this.拖拽目标 === "明度" ? "#ffffff" : "#c9d1d9";
    上下文.lineWidth = 1.5;
    上下文.stroke();

    const 不透明度条 = this.不透明度条;
    const 当前颜色 = this.拾色器类型 === "填充" ? this.填充颜色 : this.描边颜色;
    const 当前不透明度 = this.拾色器类型 === "填充" ? this.填充不透明度 : this.描边不透明度;
    const [红, 绿, 蓝] = 十六进制转RGB(当前颜色);
    上下文.save();
    上下文.beginPath();
    上下文.roundRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度, 不透明度条.高度 / 2);
    上下文.clip();
    绘制棋盘格(上下文, 不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度);
    const 不透明渐变 = 上下文.createLinearGradient(不透明度条.x, 0, 不透明度条.x + 不透明度条.宽度, 0);
    不透明渐变.addColorStop(0, `rgba(${红}, ${绿}, ${蓝}, 0)`);
    不透明渐变.addColorStop(1, `rgba(${红}, ${绿}, ${蓝}, 1)`);
    上下文.fillStyle = 不透明渐变;
    上下文.fillRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度);
    上下文.restore();
    上下文.beginPath();
    上下文.roundRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度, 不透明度条.高度 / 2);
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 不透明度thumb宽度 = 8;
    const 标记x = 不透明度条.x + 不透明度thumb宽度 / 2 + 当前不透明度 * (不透明度条.宽度 - 不透明度thumb宽度);
    上下文.beginPath();
    上下文.roundRect(标记x - 不透明度thumb宽度 / 2, 不透明度条.y, 不透明度thumb宽度, 不透明度条.高度, 2);
    上下文.fillStyle = "#24292f";
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "不透明度" || this.拖拽目标 === "不透明度" ? "#ffffff" : "#c9d1d9";
    上下文.lineWidth = 1.5;
    上下文.stroke();

    上下文.font = "12px 'Google Sans Code', 'JetBrains Mono', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textBaseline = "middle";
    上下文.textAlign = "left";
    上下文.fillStyle = "#abb4be";
    上下文.fillText("不透明度", 不透明度条.x, 不透明度条.y + 24);
    上下文.textAlign = "right";
    const 百分比 = `${Math.round(当前不透明度 * 100)}`;
    const 单位宽度 = 上下文.measureText("%").width;
    上下文.fillStyle = "#79c0ff";
    上下文.fillText(百分比, 不透明度条.x + 不透明度条.宽度 - 单位宽度 - 1, 不透明度条.y + 24);
    上下文.fillStyle = "#abb4be";
    上下文.fillText("%", 不透明度条.x + 不透明度条.宽度, 不透明度条.y + 24);

    const 颜色代码 = this.描边颜色.toUpperCase();
    上下文.font = "12px 'Google Sans Code', Consolas, monospace";
    上下文.textBaseline = "middle";
    上下文.textAlign = "left";
    const 井号 = "#";
    const 十六进制 = 颜色代码.slice(1);
    const 井号宽 = 上下文.measureText(井号).width;
    const 十六进制宽 = 上下文.measureText(十六进制).width;
    const 起始x = this.拾色器.x + (this.拾色器.宽度 - 井号宽 - 十六进制宽) / 2;
    上下文.fillStyle = "#6e7681";
    上下文.fillText(井号, 起始x, 262);
    上下文.fillStyle = "#abb4be";
    上下文.fillText(十六进制, 起始x + 井号宽, 262);
    上下文.restore();
  }

  绘制() {
    if (!this.画布宽度 || !this.画布高度) return;
    this.ctx.clearRect(0, 0, this.画布宽度, this.画布高度);
    this.ctx.fillStyle = "#0d1117";
    this.ctx.fillRect(0, 0, this.画布宽度, this.画布高度);
    this.绘制形状();
    this.绘制控件区();
    this.绘制拾色器();
    更新SVG代码("描边", [
      ["stroke-width", this.描边宽度, "描边宽度"],
      ["stroke", this.描边颜色, "描边颜色"],
      ...(this.描边不透明度 === 1 ? [] : [["stroke-opacity", 格式化不透明度(this.描边不透明度), "描边不透明度"]]),
    ]);
  }
}

new 描边演示();


class 填充演示 {
  constructor() {
    this.canvas = document.getElementById("cvs-填充");
    this.ctx = this.canvas.getContext("2d");
    this.描边宽度 = 4;
    this.描边颜色 = "#3f675f";
    this.描边不透明度 = 1;
    this.填充颜色 = "#571f58";
    this.填充不透明度 = 1;
    this.显示原始路径 = false;
    this.闭合路径 = true;
    this.拾色器类型 = null;
    this.拖拽目标 = null;
    this.拖拽点索引 = -1;
    this.悬停目标 = null;
    this.悬停点索引 = -1;
    this.描边HSV = this.十六进制转HSV(this.描边颜色);
    this.填充HSV = this.十六进制转HSV(this.填充颜色);
    this.坐标 = [];
    this.调整画布 = this.调整画布.bind(this);

    this.调整画布();
    this.绑定事件();
    this.绘制();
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

    if (this.坐标.length === 0) {
      const 可用高度 = this.画布高度 - 84;
      this.坐标 = [
        [0.4, 0.11],
        [0.72, 0.16],
        [0.78, 0.76],
        [0.28, 0.48],
      ].map(([x, y]) => ({ x: x * this.画布宽度, y: 84 + y * 可用高度 }));
    } else {
      const 水平比例 = this.画布宽度 / 旧宽度;
      const 垂直比例 = (this.画布高度 - 84) / (旧高度 - 84);
      this.坐标.forEach((点) => {
        点.x *= 水平比例;
        点.y = 84 + (点.y - 84) * 垂直比例;
        this.限制控制点(点);
      });
    }

    this.更新控件布局();
    this.绘制();
  }

  更新控件布局() {
    const 紧凑 = this.画布宽度 < 600;
    const 边距 = 紧凑 ? 12 : 20;
    const 间距 = 紧凑 ? 8 : 16;
    const 按钮宽度 = 紧凑 ? 64 : 88;
    const 颜色按钮宽度 = 紧凑 ? 36 : 40;
    const 固定宽度 = 边距 * 2 + 间距 * 5 + 按钮宽度 * 2 + 颜色按钮宽度 * 2;
    const 滑块宽度 = Math.min(230, Math.max(40, this.画布宽度 - 固定宽度));

    this.滑块 = {
      x: 边距,
      y: 42,
      宽度: 滑块宽度,
      高度: 24,
      thumb宽度: 8,
      最小值: 0,
      最大值: 50,
    };
    this.颜色按钮 = {
      描边: {
        x: this.画布宽度 - 边距 - 颜色按钮宽度 * 2 - 间距,
        y: 42,
        宽度: 颜色按钮宽度,
        高度: 24,
      },
      填充: {
        x: this.画布宽度 - 边距 - 颜色按钮宽度,
        y: 42,
        宽度: 颜色按钮宽度,
        高度: 24,
      },
    };

    const 按钮组宽度 = 按钮宽度 * 2 + 间距;
    const 滑块右侧 = this.滑块.x + this.滑块.宽度;
    const 按钮组x = 滑块右侧 + (this.颜色按钮.描边.x - 滑块右侧 - 按钮组宽度) / 2;
    this.原始路径按钮 = { x: 按钮组x, y: 36, 宽度: 按钮宽度, 高度: 32 };
    this.闭合路径按钮 = { x: 按钮组x + 按钮宽度 + 间距, y: 36, 宽度: 按钮宽度, 高度: 32 };
    this.更新拾色器位置();
  }

  更新拾色器位置() {
    const 边距 = this.画布宽度 < 600 ? 12 : 20;
    const 按钮 = this.颜色按钮[this.拾色器类型 || "描边"];
    const 拾色器宽度 = Math.min(230, this.画布宽度 - 边距 * 2);
    const 拾色器x = this.限制数值(
      按钮.x + 按钮.宽度 - 拾色器宽度,
      边距,
      this.画布宽度 - 边距 - 拾色器宽度,
    );
    this.拾色器 = { x: 拾色器x, y: 76, 宽度: 拾色器宽度, 高度: 196 };
    this.色域 = { x: 拾色器x + 12, y: 88, 宽度: 拾色器宽度 - 24, 高度: 100 };
    this.明度条 = { x: 拾色器x + 12, y: 202, 宽度: 拾色器宽度 - 24, 高度: 12 };
    this.不透明度条 = { x: 拾色器x + 12, y: 224, 宽度: 拾色器宽度 - 24, 高度: 12 };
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

  包含坐标(区域, x, y, 扩展 = 0) {
    return (
      x >= 区域.x - 扩展 &&
      x <= 区域.x + 区域.宽度 + 扩展 &&
      y >= 区域.y - 扩展 &&
      y <= 区域.y + 区域.高度 + 扩展
    );
  }

  获取控制点索引(x, y) {
    return this.坐标.findIndex((点) => Math.hypot(x - 点.x, y - 点.y) <= 12);
  }

  获取悬停目标(x, y) {
    if (this.拾色器类型 && this.包含坐标(this.色域, x, y)) return "色域";
    if (this.拾色器类型 && this.包含坐标(this.明度条, x, y, 5)) return "明度";
    if (this.拾色器类型 && this.包含坐标(this.不透明度条, x, y, 5)) return "不透明度";
    if (this.拾色器类型 && this.包含坐标(this.拾色器, x, y)) return "拾色器";
    if (this.包含坐标(this.原始路径按钮, x, y, 4)) return "原始路径";
    if (this.包含坐标(this.闭合路径按钮, x, y, 4)) return "闭合路径";
    if (this.包含坐标(this.颜色按钮.描边, x, y, 4)) return "描边颜色";
    if (this.包含坐标(this.颜色按钮.填充, x, y, 4)) return "填充颜色";
    if (this.包含坐标(this.滑块, x, y, 5)) return "描边宽度";
    if (this.获取控制点索引(x, y) !== -1) return "控制点";
    return null;
  }

  处理指针按下(事件) {
    const { x, y } = this.获取指针位置(事件);
    const 颜色类型 = this.包含坐标(this.颜色按钮.描边, x, y, 4)
      ? "描边"
      : this.包含坐标(this.颜色按钮.填充, x, y, 4)
        ? "填充"
        : null;

    if (颜色类型) {
      this.拾色器类型 = this.拾色器类型 === 颜色类型 ? null : 颜色类型;
      this.更新拾色器位置();
      this.绘制();
      return;
    }
    if (this.包含坐标(this.原始路径按钮, x, y, 4)) {
      this.拾色器类型 = null;
      this.显示原始路径 = !this.显示原始路径;
      this.绘制();
      return;
    }
    if (this.包含坐标(this.闭合路径按钮, x, y, 4)) {
      this.拾色器类型 = null;
      this.闭合路径 = !this.闭合路径;
      this.绘制();
      return;
    }

    if (this.拾色器类型 && this.包含坐标(this.色域, x, y)) {
      this.拖拽目标 = "色域";
      this.更新色域(x, y);
    } else if (this.拾色器类型 && this.包含坐标(this.明度条, x, y, 5)) {
      this.拖拽目标 = "明度";
      this.更新明度(x);
    } else if (this.拾色器类型 && this.包含坐标(this.不透明度条, x, y, 5)) {
      this.拖拽目标 = "不透明度";
      this.更新不透明度(x);
    } else if (this.拾色器类型 && this.包含坐标(this.拾色器, x, y)) {
      return;
    } else if (this.包含坐标(this.滑块, x, y, 5)) {
      this.拾色器类型 = null;
      this.拖拽目标 = "描边宽度";
      this.更新描边宽度(x);
    } else {
      const 点索引 = this.获取控制点索引(x, y);
      if (点索引 === -1) {
        this.拾色器类型 = null;
        this.绘制();
        return;
      }
      this.拾色器类型 = null;
      this.拖拽目标 = "控制点";
      this.拖拽点索引 = 点索引;
      this.悬停点索引 = 点索引;
      this.canvas.style.cursor = "grabbing";
    }

    事件.preventDefault();
    this.canvas.setPointerCapture(事件.pointerId);
    this.绘制();
  }

  处理指针移动(事件) {
    const { x, y } = this.获取指针位置(事件);

    if (this.拖拽目标 === "描边宽度") {
      this.更新描边宽度(x);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "色域") {
      this.更新色域(x, y);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "明度") {
      this.更新明度(x);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "不透明度") {
      this.更新不透明度(x);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "控制点") {
      this.更新控制点(x, y);
      this.绘制();
      return;
    }

    const 悬停目标 = this.获取悬停目标(x, y);
    const 悬停点索引 = 悬停目标 === "控制点" ? this.获取控制点索引(x, y) : -1;
    if (悬停目标 !== this.悬停目标 || 悬停点索引 !== this.悬停点索引) {
      this.悬停目标 = 悬停目标;
      this.悬停点索引 = 悬停点索引;
      this.绘制();
    }
    if (悬停目标 === "描边宽度" || 悬停目标 === "明度" || 悬停目标 === "不透明度") {
      this.canvas.style.cursor = "ew-resize";
    } else if (悬停目标 === "色域") {
      this.canvas.style.cursor = "crosshair";
    } else if (["原始路径", "闭合路径", "描边颜色", "填充颜色"].includes(悬停目标)) {
      this.canvas.style.cursor = "pointer";
    } else if (悬停目标 === "控制点") {
      this.canvas.style.cursor = "grab";
    } else {
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    }
  }

  处理指针抬起(事件) {
    if (this.canvas.hasPointerCapture(事件.pointerId)) {
      this.canvas.releasePointerCapture(事件.pointerId);
    }
    this.拖拽目标 = null;
    this.拖拽点索引 = -1;
    this.绘制();
  }

  处理指针取消() {
    this.拖拽目标 = null;
    this.拖拽点索引 = -1;
    this.悬停目标 = null;
    this.悬停点索引 = -1;
    this.绘制();
  }

  处理指针离开() {
    if (this.拖拽目标 !== null) return;
    this.悬停目标 = null;
    this.悬停点索引 = -1;
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    this.绘制();
  }

  更新描边宽度(x) {
    const 可移动宽度 = this.滑块.宽度 - this.滑块.thumb宽度;
    const 相对位置 = this.限制数值(x - this.滑块.x - this.滑块.thumb宽度 / 2, 0, 可移动宽度);
    this.描边宽度 = Math.round((相对位置 / 可移动宽度) * this.滑块.最大值);
  }

  更新控制点(x, y) {
    const 点 = this.坐标[this.拖拽点索引];
    点.x = x;
    点.y = y;
    this.限制控制点(点);
  }

  限制控制点(点) {
    const 半径 = 8;
    点.x = this.限制数值(点.x, 半径, this.画布宽度 - 半径);
    点.y = this.限制数值(点.y, 84 + 半径, this.画布高度 - 半径);
  }

  获取当前HSV() {
    return this.拾色器类型 === "填充" ? this.填充HSV : this.描边HSV;
  }

  更新色域(x, y) {
    const 颜色 = this.获取当前HSV();
    颜色.h = this.限制数值((x - this.色域.x) / this.色域.宽度, 0, 1) * 360;
    颜色.s = this.限制数值((y - this.色域.y) / this.色域.高度, 0, 1);
    this.更新当前颜色();
  }

  更新明度(x) {
    this.获取当前HSV().v = this.限制数值((x - this.明度条.x) / this.明度条.宽度, 0, 1);
    this.更新当前颜色();
  }

  更新不透明度(x) {
    const 值 = this.限制数值((x - this.不透明度条.x) / this.不透明度条.宽度, 0, 1);
    if (this.拾色器类型 === "填充") this.填充不透明度 = 值;
    else this.描边不透明度 = 值;
  }

  更新当前颜色() {
    const 颜色 = this.获取当前HSV();
    const 十六进制 = this.HSV转十六进制(颜色.h, 颜色.s, 颜色.v);
    if (this.拾色器类型 === "填充") this.填充颜色 = 十六进制;
    else this.描边颜色 = 十六进制;
  }

  十六进制转HSV(十六进制) {
    const [r, g, b] = [1, 3, 5].map((起始位置) => parseInt(十六进制.slice(起始位置, 起始位置 + 2), 16) / 255);
    const 最大值 = Math.max(r, g, b);
    const 最小值 = Math.min(r, g, b);
    const 差值 = 最大值 - 最小值;
    let h = 0;

    if (差值 !== 0) {
      if (最大值 === r) h = 60 * (((g - b) / 差值) % 6);
      else if (最大值 === g) h = 60 * ((b - r) / 差值 + 2);
      else h = 60 * ((r - g) / 差值 + 4);
    }
    if (h < 0) h += 360;

    return { h, s: 最大值 === 0 ? 0 : 差值 / 最大值, v: 最大值 };
  }

  HSV转十六进制(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let rgb;

    if (h < 60) rgb = [c, x, 0];
    else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c];
    else rgb = [c, 0, x];

    return `#${rgb
      .map((分量) =>
        Math.round((分量 + m) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`;
  }

  创建多边形路径() {
    const 路径 = new Path2D();
    路径.moveTo(this.坐标[0].x, this.坐标[0].y);
    this.坐标.slice(1).forEach((点) => 路径.lineTo(点.x, 点.y));
    if (this.闭合路径) 路径.closePath();
    return 路径;
  }

  绘制双层描边(路径) {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.strokeStyle = this.描边颜色;
    上下文.globalAlpha = this.描边不透明度;
    if (this.描边宽度 > 0) {
      上下文.lineWidth = this.描边宽度;
      上下文.stroke(路径);
    }
    if (this.显示原始路径) {
      上下文.globalAlpha = 1;
      上下文.strokeStyle = "#f0f6fc";
      上下文.lineWidth = 1;
      上下文.stroke(路径);
    }
    上下文.restore();
  }

  绘制控制点() {
    const 上下文 = this.ctx;
    this.坐标.forEach((点, 索引) => {
      const 激活 = 索引 === this.悬停点索引 || 索引 === this.拖拽点索引;
      上下文.save();
      上下文.beginPath();
      上下文.arc(点.x, 点.y, 激活 ? 7 : 6, 0, Math.PI * 2);
      上下文.fillStyle = 激活 ? "#ffd166" : "#161b22";
      上下文.fill();
      上下文.strokeStyle = 激活 ? "#ffd166" : "#f0f6fc";
      上下文.lineWidth = 1;
      上下文.stroke();
      上下文.restore();
    });
  }

  绘制形状() {
    const 路径 = this.创建多边形路径();
    this.ctx.save();
    this.ctx.fillStyle = this.填充颜色;
    this.ctx.globalAlpha = this.填充不透明度;
    this.ctx.fill(路径);
    this.ctx.restore();
    this.绘制双层描边(路径);
    this.绘制控制点();
  }

  绘制开关按钮(按钮, 文本, 选中, 悬停) {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.beginPath();
    上下文.roundRect(按钮.x, 按钮.y, 按钮.宽度, 按钮.高度, 4);
    上下文.fillStyle = 选中 ? "#3f675f" : "#30363d";
    上下文.fill();
    上下文.strokeStyle = 悬停 ? "#f0f6fc" : 选中 ? "#63c7b2" : "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();
    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textAlign = "center";
    上下文.textBaseline = "middle";
    上下文.fillStyle = 选中 ? "#f0f6fc" : "#8b949e";
    上下文.fillText(文本, 按钮.x + 按钮.宽度 / 2, 按钮.y + 按钮.高度 / 2 + 1.5);
    上下文.restore();
  }

  绘制颜色按钮(类型) {
    const 上下文 = this.ctx;
    const 按钮 = this.颜色按钮[类型];
    const 悬停目标 = `${类型}颜色`;
    上下文.save();
    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textAlign = "center";
    上下文.textBaseline = "bottom";
    上下文.fillStyle = this.悬停目标 === 悬停目标 ? "#f0f6fc" : "#abb4be";
    上下文.fillText(类型, 按钮.x + 按钮.宽度 / 2, 30);
    上下文.beginPath();
    上下文.roundRect(按钮.x, 按钮.y, 按钮.宽度, 按钮.高度, 4);
    上下文.fillStyle = 类型 === "描边" ? this.描边颜色 : this.填充颜色;
    上下文.fill();
    上下文.strokeStyle =
      this.悬停目标 === 悬停目标 || this.拾色器类型 === 类型 ? "#f0f6fc" : "#6e7681";
    上下文.lineWidth = 1;
    上下文.stroke();
    上下文.restore();
  }

  绘制控件区() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.fillStyle = "#161b22";
    上下文.fillRect(0, 0, this.画布宽度, 84);
    上下文.strokeStyle = "#30363d";
    上下文.lineWidth = 1;
    上下文.beginPath();
    上下文.moveTo(0, 84.5);
    上下文.lineTo(this.画布宽度, 84.5);
    上下文.stroke();

    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textBaseline = "bottom";
    上下文.fillStyle = this.悬停目标 === "描边宽度" ? "#f0f6fc" : "#abb4be";
    上下文.textAlign = "left";
    上下文.fillText(this.画布宽度 < 400 ? "宽度" : "描边宽度", this.滑块.x, 30);
    上下文.textAlign = "right";
    const 数值右侧 = this.滑块.x + this.滑块.宽度;
    const 单位宽度 = 上下文.measureText("px").width;
    上下文.fillStyle = "#8b949e";
    上下文.fillText("px", 数值右侧, 30);
    上下文.fillStyle = "#79c0ff";
    上下文.fillText(`${this.描边宽度}`, 数值右侧 - 单位宽度 - 2, 30);

    const 进度比例 = this.描边宽度 / this.滑块.最大值;
    const thumb中心x =
      this.滑块.x + this.滑块.thumb宽度 / 2 + 进度比例 * (this.滑块.宽度 - this.滑块.thumb宽度);
    上下文.beginPath();
    上下文.roundRect(this.滑块.x, this.滑块.y, this.滑块.宽度, this.滑块.高度, this.滑块.高度 / 2);
    上下文.fillStyle = "#30363d";
    上下文.fill();

    const 进度宽度 = 进度比例 * this.滑块.宽度;
    if (进度宽度 > 0) {
      上下文.save();
      上下文.beginPath();
      上下文.rect(this.滑块.x, this.滑块.y, 进度宽度, this.滑块.高度);
      上下文.clip();
      上下文.globalAlpha = 0.65;
      上下文.fillStyle = "#59a0df";
      上下文.beginPath();
      上下文.roundRect(this.滑块.x, this.滑块.y, this.滑块.宽度, this.滑块.高度, this.滑块.高度 / 2);
      上下文.fill();
      上下文.restore();
    }

    const 滑块激活 = this.悬停目标 === "描边宽度" || this.拖拽目标 === "描边宽度";
    上下文.beginPath();
    上下文.roundRect(
      thumb中心x - this.滑块.thumb宽度 / 2,
      this.滑块.y,
      this.滑块.thumb宽度,
      this.滑块.高度,
      2,
    );
    上下文.fillStyle = 滑块激活 ? "#ffffff" : "#c9d1d9";
    上下文.fill();
    上下文.restore();

    this.绘制开关按钮(this.原始路径按钮, "原始路径", this.显示原始路径, this.悬停目标 === "原始路径");
    this.绘制开关按钮(this.闭合路径按钮, "闭合路径", this.闭合路径, this.悬停目标 === "闭合路径");
    this.绘制颜色按钮("描边");
    this.绘制颜色按钮("填充");
  }

  绘制拾色器() {
    if (!this.拾色器类型) return;

    const 上下文 = this.ctx;
    const { h, s, v } = this.获取当前HSV();
    上下文.save();
    上下文.shadowColor = "#000a";
    上下文.shadowBlur = 16;
    上下文.shadowOffsetY = 6;
    上下文.beginPath();
    上下文.roundRect(this.拾色器.x, this.拾色器.y, this.拾色器.宽度, this.拾色器.高度, 8);
    上下文.fillStyle = "#1c2128";
    上下文.fill();
    上下文.shadowColor = "transparent";
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 色相渐变 = 上下文.createLinearGradient(this.色域.x, 0, this.色域.x + this.色域.宽度, 0);
    for (let 索引 = 0; 索引 <= 6; 索引 += 1) {
      色相渐变.addColorStop(索引 / 6, this.HSV转十六进制(索引 * 60, 1, v));
    }
    上下文.fillStyle = 色相渐变;
    上下文.fillRect(this.色域.x, this.色域.y, this.色域.宽度, this.色域.高度);

    const 灰度 = Math.round(v * 255);
    const 饱和度渐变 = 上下文.createLinearGradient(0, this.色域.y, 0, this.色域.y + this.色域.高度);
    饱和度渐变.addColorStop(0, `rgba(${灰度}, ${灰度}, ${灰度}, 1)`);
    饱和度渐变.addColorStop(1, `rgba(${灰度}, ${灰度}, ${灰度}, 0)`);
    上下文.fillStyle = 饱和度渐变;
    上下文.fillRect(this.色域.x, this.色域.y, this.色域.宽度, this.色域.高度);

    const 色域标记x = this.色域.x + (h / 360) * this.色域.宽度;
    const 色域标记y = this.色域.y + s * this.色域.高度;
    上下文.beginPath();
    上下文.arc(色域标记x, 色域标记y, 5, 0, Math.PI * 2);
    上下文.strokeStyle = "#000000";
    上下文.lineWidth = 4;
    上下文.stroke();
    上下文.strokeStyle = "#ffffff";
    上下文.lineWidth = 2;
    上下文.stroke();

    const 明度条 = this.明度条;
    const 明度渐变 = 上下文.createLinearGradient(明度条.x, 0, 明度条.x + 明度条.宽度, 0);
    明度渐变.addColorStop(0, "#000000");
    明度渐变.addColorStop(1, this.HSV转十六进制(h, s, 1));
    上下文.beginPath();
    上下文.roundRect(明度条.x, 明度条.y, 明度条.宽度, 明度条.高度, 明度条.高度 / 2);
    上下文.fillStyle = 明度渐变;
    上下文.fill();
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 明度thumb宽度 = 8;
    const 明度标记x = 明度条.x + 明度thumb宽度 / 2 + v * (明度条.宽度 - 明度thumb宽度);
    上下文.beginPath();
    上下文.roundRect(明度标记x - 明度thumb宽度 / 2, 明度条.y, 明度thumb宽度, 明度条.高度, 2);
    上下文.fillStyle = "#24292f";
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "明度" || this.拖拽目标 === "明度" ? "#ffffff" : "#c9d1d9";
    上下文.lineWidth = 1.5;
    上下文.stroke();

    const 不透明度条 = this.不透明度条;
    const 当前颜色 = this.拾色器类型 === "填充" ? this.填充颜色 : this.描边颜色;
    const 当前不透明度 = this.拾色器类型 === "填充" ? this.填充不透明度 : this.描边不透明度;
    const [红, 绿, 蓝] = 十六进制转RGB(当前颜色);
    上下文.save();
    上下文.beginPath();
    上下文.roundRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度, 不透明度条.高度 / 2);
    上下文.clip();
    绘制棋盘格(上下文, 不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度);
    const 不透明渐变 = 上下文.createLinearGradient(不透明度条.x, 0, 不透明度条.x + 不透明度条.宽度, 0);
    不透明渐变.addColorStop(0, `rgba(${红}, ${绿}, ${蓝}, 0)`);
    不透明渐变.addColorStop(1, `rgba(${红}, ${绿}, ${蓝}, 1)`);
    上下文.fillStyle = 不透明渐变;
    上下文.fillRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度);
    上下文.restore();
    上下文.beginPath();
    上下文.roundRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度, 不透明度条.高度 / 2);
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 不透明度thumb宽度 = 8;
    const 标记x = 不透明度条.x + 不透明度thumb宽度 / 2 + 当前不透明度 * (不透明度条.宽度 - 不透明度thumb宽度);
    上下文.beginPath();
    上下文.roundRect(标记x - 不透明度thumb宽度 / 2, 不透明度条.y, 不透明度thumb宽度, 不透明度条.高度, 2);
    上下文.fillStyle = "#24292f";
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "不透明度" || this.拖拽目标 === "不透明度" ? "#ffffff" : "#c9d1d9";
    上下文.lineWidth = 1.5;
    上下文.stroke();

    上下文.font = "12px 'Google Sans Code', 'JetBrains Mono', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textBaseline = "middle";
    上下文.textAlign = "left";
    上下文.fillStyle = "#abb4be";
    上下文.fillText("不透明度", 不透明度条.x, 不透明度条.y + 24);
    上下文.textAlign = "right";
    const 百分比 = `${Math.round(当前不透明度 * 100)}`;
    const 单位宽度 = 上下文.measureText("%").width;
    上下文.fillStyle = "#79c0ff";
    上下文.fillText(百分比, 不透明度条.x + 不透明度条.宽度 - 单位宽度 - 1, 不透明度条.y + 24);
    上下文.fillStyle = "#abb4be";
    上下文.fillText("%", 不透明度条.x + 不透明度条.宽度, 不透明度条.y + 24);

    const 颜色代码 = (this.拾色器类型 === "填充" ? this.填充颜色 : this.描边颜色).toUpperCase();
    上下文.font = "12px 'Google Sans Code', Consolas, monospace";
    上下文.textBaseline = "middle";
    上下文.textAlign = "left";
    const 井号 = "#";
    const 十六进制 = 颜色代码.slice(1);
    const 井号宽 = 上下文.measureText(井号).width;
    const 十六进制宽 = 上下文.measureText(十六进制).width;
    const 起始x = this.拾色器.x + (this.拾色器.宽度 - 井号宽 - 十六进制宽) / 2;
    上下文.fillStyle = "#6e7681";
    上下文.fillText(井号, 起始x, 262);
    上下文.fillStyle = "#abb4be";
    上下文.fillText(十六进制, 起始x + 井号宽, 262);
    上下文.restore();
  }

  绘制() {
    if (!this.画布宽度 || !this.画布高度) return;
    this.ctx.clearRect(0, 0, this.画布宽度, this.画布高度);
    this.ctx.fillStyle = "#0d1117";
    this.ctx.fillRect(0, 0, this.画布宽度, this.画布高度);
    this.绘制形状();
    this.绘制控件区();
    this.绘制拾色器();
    更新SVG代码("填充", [
      ["stroke-width", this.描边宽度, "描边宽度"],
      ["stroke", this.描边颜色, "描边颜色"],
      ["fill", this.填充颜色, "填充颜色"],
      ...(this.描边不透明度 === 1 ? [] : [["stroke-opacity", 格式化不透明度(this.描边不透明度), "描边不透明度"]]),
      ...(this.填充不透明度 === 1 ? [] : [["fill-opacity", 格式化不透明度(this.填充不透明度), "填充不透明度"]]),
    ]);
  }
}

new 填充演示();


class 线头演示 {
  constructor() {
    this.canvas = document.getElementById("cvs-线头");
    this.ctx = this.canvas.getContext("2d");
    this.描边宽度 = 30;
    this.描边颜色 = "#3f675f";
    this.描边不透明度 = 1;
    this.显示原始路径 = false;
    this.线头 = "butt";
    this.拾色器打开 = false;
    this.拖拽目标 = null;
    this.悬停目标 = null;
    this.颜色 = this.十六进制转HSV(this.描边颜色);
    this.调整画布 = this.调整画布.bind(this);

    this.调整画布();
    this.绑定事件();
    this.绘制();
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
    this.更新控件布局();
    this.绘制();
  }

  更新控件布局() {
    const 极窄 = this.画布宽度 < 400;
    const 紧凑 = this.画布宽度 < 600;
    const 边距 = 极窄 ? 8 : 紧凑 ? 12 : 20;
    const 间距 = 极窄 ? 4 : 紧凑 ? 8 : 16;
    const 原始路径按钮宽度 = 极窄 ? 48 : 紧凑 ? 64 : 80;
    const 颜色按钮宽度 = 极窄 ? 28 : 紧凑 ? 36 : 40;
    const 字号 = 极窄 ? 10 : 紧凑 ? 12 : 14;
    const 线头选项 = [
      { 值: "butt", 文本: "平" },
      { 值: "round", 文本: "圆" },
      { 值: "square", 文本: "方" },
    ];
    this.ctx.save();
    this.ctx.font = `${字号}px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif`;
    const 线头按钮宽度组 = 线头选项.map((选项) => this.ctx.measureText(选项.文本).width + 20);
    this.ctx.restore();
    const 线头组宽度 = 线头按钮宽度组.reduce((总宽度, 宽度) => 总宽度 + 宽度, 0) - 2;
    const 线头间距 = 50;
    const 固定宽度 = 边距 * 2 + 间距 * 2 + 线头间距 + 原始路径按钮宽度 + 线头组宽度 + 颜色按钮宽度;
    const 滑块宽度 = Math.min(230, Math.max(20, this.画布宽度 - 固定宽度));

    this.滑块 = {
      x: 边距,
      y: 42,
      宽度: 滑块宽度,
      高度: 24,
      thumb宽度: 8,
      最小值: 0,
      最大值: 50,
    };
    this.颜色按钮 = {
      x: this.画布宽度 - 边距 - 颜色按钮宽度,
      y: 42,
      宽度: 颜色按钮宽度,
      高度: 24,
    };

    const 滑块右侧 = this.滑块.x + this.滑块.宽度;
    const 按钮组合宽度 = 原始路径按钮宽度 + 线头间距 + 线头组宽度;
    const 原始路径按钮x = 滑块右侧 + (this.颜色按钮.x - 滑块右侧 - 按钮组合宽度) / 2;
    this.原始路径按钮 = { x: 原始路径按钮x, y: 36, 宽度: 原始路径按钮宽度, 高度: 32 };
    const 线头组x = 原始路径按钮x + 原始路径按钮宽度 + 线头间距;
    this.线头组 = { x: 线头组x, 宽度: 线头组宽度 };
    let 当前x = 线头组x;
    this.线头按钮 = 线头选项.map((选项, 索引) => {
      const 按钮 = { ...选项, x: 当前x, y: 36, 宽度: 线头按钮宽度组[索引], 高度: 32 };
      当前x += 线头按钮宽度组[索引] - 1;
      return 按钮;
    });

    const 拾色器宽度 = Math.min(230, this.画布宽度 - 边距 * 2);
    const 拾色器x = this.限制数值(
      this.颜色按钮.x + this.颜色按钮.宽度 - 拾色器宽度,
      边距,
      this.画布宽度 - 边距 - 拾色器宽度,
    );
    this.拾色器 = { x: 拾色器x, y: 76, 宽度: 拾色器宽度, 高度: 196 };
    this.色域 = { x: 拾色器x + 12, y: 88, 宽度: 拾色器宽度 - 24, 高度: 100 };
    this.明度条 = { x: 拾色器x + 12, y: 202, 宽度: 拾色器宽度 - 24, 高度: 12 };
    this.不透明度条 = { x: 拾色器x + 12, y: 224, 宽度: 拾色器宽度 - 24, 高度: 12 };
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

  包含坐标(区域, x, y, 扩展 = 0) {
    return (
      x >= 区域.x - 扩展 &&
      x <= 区域.x + 区域.宽度 + 扩展 &&
      y >= 区域.y - 扩展 &&
      y <= 区域.y + 区域.高度 + 扩展
    );
  }

  获取悬停目标(x, y) {
    if (this.拾色器打开 && this.包含坐标(this.色域, x, y)) return "色域";
    if (this.拾色器打开 && this.包含坐标(this.明度条, x, y, 5)) return "明度";
    if (this.拾色器打开 && this.包含坐标(this.不透明度条, x, y, 5)) return "不透明度";
    if (this.拾色器打开 && this.包含坐标(this.拾色器, x, y)) return "拾色器";
    if (this.包含坐标(this.原始路径按钮, x, y, 4)) return "原始路径";
    if (this.包含坐标(this.颜色按钮, x, y, 4)) return "描边颜色";
    if (this.包含坐标(this.滑块, x, y, 5)) return "描边宽度";
    const 按钮 = this.线头按钮.findLast((按钮) => this.包含坐标(按钮, x, y, 2));
    return 按钮 ? `线头-${按钮.值}` : null;
  }

  处理指针按下(事件) {
    const { x, y } = this.获取指针位置(事件);

    if (this.包含坐标(this.颜色按钮, x, y, 4)) {
      this.拾色器打开 = !this.拾色器打开;
      this.绘制();
      return;
    }
    if (this.包含坐标(this.原始路径按钮, x, y, 4)) {
      this.拾色器打开 = false;
      this.显示原始路径 = !this.显示原始路径;
      this.绘制();
      return;
    }
    const 线头按钮 = this.线头按钮.findLast((按钮) => this.包含坐标(按钮, x, y, 2));
    if (线头按钮) {
      this.拾色器打开 = false;
      this.线头 = 线头按钮.值;
      this.绘制();
      return;
    }

    if (this.拾色器打开 && this.包含坐标(this.色域, x, y)) {
      this.拖拽目标 = "色域";
      this.更新色域(x, y);
    } else if (this.拾色器打开 && this.包含坐标(this.明度条, x, y, 5)) {
      this.拖拽目标 = "明度";
      this.更新明度(x);
    } else if (this.拾色器打开 && this.包含坐标(this.不透明度条, x, y, 5)) {
      this.拖拽目标 = "不透明度";
      this.更新不透明度(x);
    } else if (this.拾色器打开 && this.包含坐标(this.拾色器, x, y)) {
      return;
    } else if (this.包含坐标(this.滑块, x, y, 5)) {
      this.拾色器打开 = false;
      this.拖拽目标 = "描边宽度";
      this.更新描边宽度(x);
    } else {
      this.拾色器打开 = false;
      this.绘制();
      return;
    }

    事件.preventDefault();
    this.canvas.setPointerCapture(事件.pointerId);
    this.绘制();
  }

  处理指针移动(事件) {
    const { x, y } = this.获取指针位置(事件);

    if (this.拖拽目标 === "描边宽度") {
      this.更新描边宽度(x);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "色域") {
      this.更新色域(x, y);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "明度") {
      this.更新明度(x);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "不透明度") {
      this.更新不透明度(x);
      this.绘制();
      return;
    }

    const 悬停目标 = this.获取悬停目标(x, y);
    if (悬停目标 !== this.悬停目标) {
      this.悬停目标 = 悬停目标;
      this.绘制();
    }
    if (悬停目标 === "描边宽度" || 悬停目标 === "明度" || 悬停目标 === "不透明度") {
      this.canvas.style.cursor = "ew-resize";
    } else if (悬停目标 === "色域") {
      this.canvas.style.cursor = "crosshair";
    } else if (悬停目标 === "描边颜色" || 悬停目标 === "原始路径" || 悬停目标?.startsWith("线头-")) {
      this.canvas.style.cursor = "pointer";
    } else {
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    }
  }

  处理指针抬起(事件) {
    if (this.canvas.hasPointerCapture(事件.pointerId)) {
      this.canvas.releasePointerCapture(事件.pointerId);
    }
    this.拖拽目标 = null;
    this.绘制();
  }

  处理指针取消() {
    this.拖拽目标 = null;
    this.悬停目标 = null;
    this.绘制();
  }

  处理指针离开() {
    if (this.拖拽目标 !== null) return;
    this.悬停目标 = null;
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    this.绘制();
  }

  更新描边宽度(x) {
    const 可移动宽度 = this.滑块.宽度 - this.滑块.thumb宽度;
    const 相对位置 = this.限制数值(x - this.滑块.x - this.滑块.thumb宽度 / 2, 0, 可移动宽度);
    this.描边宽度 = Math.round((相对位置 / 可移动宽度) * this.滑块.最大值);
  }

  更新色域(x, y) {
    this.颜色.h = this.限制数值((x - this.色域.x) / this.色域.宽度, 0, 1) * 360;
    this.颜色.s = this.限制数值((y - this.色域.y) / this.色域.高度, 0, 1);
    this.更新描边颜色();
  }

  更新明度(x) {
    this.颜色.v = this.限制数值((x - this.明度条.x) / this.明度条.宽度, 0, 1);
    this.更新描边颜色();
  }

  更新不透明度(x) {
    this.描边不透明度 = this.限制数值((x - this.不透明度条.x) / this.不透明度条.宽度, 0, 1);
  }

  更新描边颜色() {
    this.描边颜色 = this.HSV转十六进制(this.颜色.h, this.颜色.s, this.颜色.v);
  }

  十六进制转HSV(十六进制) {
    const [r, g, b] = [1, 3, 5].map((起始位置) => parseInt(十六进制.slice(起始位置, 起始位置 + 2), 16) / 255);
    const 最大值 = Math.max(r, g, b);
    const 最小值 = Math.min(r, g, b);
    const 差值 = 最大值 - 最小值;
    let h = 0;

    if (差值 !== 0) {
      if (最大值 === r) h = 60 * (((g - b) / 差值) % 6);
      else if (最大值 === g) h = 60 * ((b - r) / 差值 + 2);
      else h = 60 * ((r - g) / 差值 + 4);
    }
    if (h < 0) h += 360;

    return { h, s: 最大值 === 0 ? 0 : 差值 / 最大值, v: 最大值 };
  }

  HSV转十六进制(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let rgb;

    if (h < 60) rgb = [c, x, 0];
    else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c];
    else rgb = [c, 0, x];

    return `#${rgb
      .map((分量) =>
        Math.round((分量 + m) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`;
  }

  创建叉叉路径() {
    const 可用高度 = Math.max(1, this.画布高度 - 108);
    const 半径 = Math.max(20, Math.min(120, (this.画布宽度 - 100) / 2, 可用高度 * 0.32));
    const 中心x = this.画布宽度 / 2;
    const 中心y = 84 + 可用高度 / 2;
    const 端点距离 = 半径 * 0.76;
    const 路径 = new Path2D();
    路径.moveTo(中心x - 端点距离, 中心y - 端点距离);
    路径.lineTo(中心x + 端点距离, 中心y + 端点距离);
    路径.moveTo(中心x + 端点距离, 中心y - 端点距离);
    路径.lineTo(中心x - 端点距离, 中心y + 端点距离);
    return 路径;
  }

  绘制形状() {
    const 上下文 = this.ctx;
    const 路径 = this.创建叉叉路径();
    上下文.save();
    上下文.strokeStyle = this.描边颜色;
    上下文.globalAlpha = this.描边不透明度;
    上下文.lineCap = this.线头;
    if (this.描边宽度 > 0) {
      上下文.lineWidth = this.描边宽度;
      上下文.stroke(路径);
    }
    if (this.显示原始路径) {
      上下文.globalAlpha = 1;
      上下文.strokeStyle = "#f0f6fc";
      上下文.lineWidth = 1;
      上下文.stroke(路径);
    }
    上下文.restore();
  }

  绘制开关按钮(按钮, 文本, 选中, 悬停, 圆角 = 4) {
    const 上下文 = this.ctx;
    const 字号 = this.画布宽度 < 400 ? 10 : this.画布宽度 < 600 ? 12 : 14;
    上下文.save();
    上下文.beginPath();
    上下文.roundRect(按钮.x, 按钮.y, 按钮.宽度, 按钮.高度, 圆角);
    上下文.fillStyle = 选中 ? "#3f675f" : "#30363d";
    上下文.fill();
    上下文.strokeStyle = 悬停 && !选中 ? "#f0f6fc" : 选中 ? "#63c7b2" : "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();
    上下文.font = `${字号}px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif`;
    上下文.textAlign = "center";
    上下文.textBaseline = "middle";
    上下文.fillStyle = 选中 ? "#f0f6fc" : "#8b949e";
    上下文.fillText(文本, 按钮.x + 按钮.宽度 / 2, 按钮.y + 按钮.高度 / 2 + 1.5);
    上下文.restore();
  }

  绘制颜色按钮() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textAlign = "center";
    上下文.textBaseline = "bottom";
    上下文.fillStyle = this.悬停目标 === "描边颜色" ? "#f0f6fc" : "#abb4be";
    上下文.fillText("描边", this.颜色按钮.x + this.颜色按钮.宽度 / 2, 30);
    上下文.beginPath();
    上下文.roundRect(this.颜色按钮.x, this.颜色按钮.y, this.颜色按钮.宽度, this.颜色按钮.高度, 4);
    上下文.fillStyle = this.描边颜色;
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "描边颜色" || this.拾色器打开 ? "#f0f6fc" : "#6e7681";
    上下文.lineWidth = 1;
    上下文.stroke();
    上下文.restore();
  }

  绘制控件区() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.fillStyle = "#161b22";
    上下文.fillRect(0, 0, this.画布宽度, 84);
    上下文.strokeStyle = "#30363d";
    上下文.lineWidth = 1;
    上下文.beginPath();
    上下文.moveTo(0, 84.5);
    上下文.lineTo(this.画布宽度, 84.5);
    上下文.stroke();

    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textBaseline = "bottom";
    上下文.fillStyle = this.悬停目标 === "描边宽度" ? "#f0f6fc" : "#abb4be";
    上下文.textAlign = "left";
    上下文.fillText(this.画布宽度 < 400 ? "宽度" : "描边宽度", this.滑块.x, 30);
    上下文.textAlign = "right";
    const 数值右侧 = this.滑块.x + this.滑块.宽度;
    const 单位宽度 = 上下文.measureText("px").width;
    上下文.fillStyle = "#8b949e";
    上下文.fillText("px", 数值右侧, 30);
    上下文.fillStyle = "#79c0ff";
    上下文.fillText(`${this.描边宽度}`, 数值右侧 - 单位宽度 - 2, 30);

    const 进度比例 = this.描边宽度 / this.滑块.最大值;
    const thumb中心x =
      this.滑块.x + this.滑块.thumb宽度 / 2 + 进度比例 * (this.滑块.宽度 - this.滑块.thumb宽度);
    上下文.beginPath();
    上下文.roundRect(this.滑块.x, this.滑块.y, this.滑块.宽度, this.滑块.高度, this.滑块.高度 / 2);
    上下文.fillStyle = "#30363d";
    上下文.fill();

    const 进度宽度 = 进度比例 * this.滑块.宽度;
    if (进度宽度 > 0) {
      上下文.save();
      上下文.beginPath();
      上下文.rect(this.滑块.x, this.滑块.y, 进度宽度, this.滑块.高度);
      上下文.clip();
      上下文.globalAlpha = 0.65;
      上下文.fillStyle = "#59a0df";
      上下文.beginPath();
      上下文.roundRect(this.滑块.x, this.滑块.y, this.滑块.宽度, this.滑块.高度, this.滑块.高度 / 2);
      上下文.fill();
      上下文.restore();
    }

    const 滑块激活 = this.悬停目标 === "描边宽度" || this.拖拽目标 === "描边宽度";
    上下文.beginPath();
    上下文.roundRect(
      thumb中心x - this.滑块.thumb宽度 / 2,
      this.滑块.y,
      this.滑块.thumb宽度,
      this.滑块.高度,
      2,
    );
    上下文.fillStyle = 滑块激活 ? "#ffffff" : "#c9d1d9";
    上下文.fill();

    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textAlign = "center";
    上下文.fillStyle = "#abb4be";
    上下文.fillText("线头", this.线头组.x + this.线头组.宽度 / 2, 30);
    上下文.restore();

    this.绘制开关按钮(this.原始路径按钮, "原始路径", this.显示原始路径, this.悬停目标 === "原始路径");
    const 普通按钮 = this.线头按钮.filter(
      (按钮) => 按钮.值 !== this.线头 && this.悬停目标 !== `线头-${按钮.值}`,
    );
    const 选中按钮 = this.线头按钮.filter(
      (按钮) => 按钮.值 === this.线头 && this.悬停目标 !== `线头-${按钮.值}`,
    );
    const 悬停按钮 = this.线头按钮.filter((按钮) => this.悬停目标 === `线头-${按钮.值}`);
    const 线头按钮绘制顺序 = [...普通按钮, ...选中按钮, ...悬停按钮];
    线头按钮绘制顺序.forEach((按钮) => {
      const 索引 = this.线头按钮.indexOf(按钮);
      const 圆角 = 索引 === 0 ? [4, 0, 0, 4] : 索引 === 2 ? [0, 4, 4, 0] : 0;
      this.绘制开关按钮(按钮, 按钮.文本, this.线头 === 按钮.值, this.悬停目标 === `线头-${按钮.值}`, 圆角);
    });
    this.绘制颜色按钮();
  }

  绘制拾色器() {
    if (!this.拾色器打开) return;

    const 上下文 = this.ctx;
    const { h, s, v } = this.颜色;
    上下文.save();
    上下文.shadowColor = "#000a";
    上下文.shadowBlur = 16;
    上下文.shadowOffsetY = 6;
    上下文.beginPath();
    上下文.roundRect(this.拾色器.x, this.拾色器.y, this.拾色器.宽度, this.拾色器.高度, 8);
    上下文.fillStyle = "#1c2128";
    上下文.fill();
    上下文.shadowColor = "transparent";
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 色相渐变 = 上下文.createLinearGradient(this.色域.x, 0, this.色域.x + this.色域.宽度, 0);
    for (let 索引 = 0; 索引 <= 6; 索引 += 1) {
      色相渐变.addColorStop(索引 / 6, this.HSV转十六进制(索引 * 60, 1, v));
    }
    上下文.fillStyle = 色相渐变;
    上下文.fillRect(this.色域.x, this.色域.y, this.色域.宽度, this.色域.高度);

    const 灰度 = Math.round(v * 255);
    const 饱和度渐变 = 上下文.createLinearGradient(0, this.色域.y, 0, this.色域.y + this.色域.高度);
    饱和度渐变.addColorStop(0, `rgba(${灰度}, ${灰度}, ${灰度}, 1)`);
    饱和度渐变.addColorStop(1, `rgba(${灰度}, ${灰度}, ${灰度}, 0)`);
    上下文.fillStyle = 饱和度渐变;
    上下文.fillRect(this.色域.x, this.色域.y, this.色域.宽度, this.色域.高度);

    const 色域标记x = this.色域.x + (h / 360) * this.色域.宽度;
    const 色域标记y = this.色域.y + s * this.色域.高度;
    上下文.beginPath();
    上下文.arc(色域标记x, 色域标记y, 5, 0, Math.PI * 2);
    上下文.strokeStyle = "#000000";
    上下文.lineWidth = 4;
    上下文.stroke();
    上下文.strokeStyle = "#ffffff";
    上下文.lineWidth = 2;
    上下文.stroke();

    const 明度条 = this.明度条;
    const 明度渐变 = 上下文.createLinearGradient(明度条.x, 0, 明度条.x + 明度条.宽度, 0);
    明度渐变.addColorStop(0, "#000000");
    明度渐变.addColorStop(1, this.HSV转十六进制(h, s, 1));
    上下文.beginPath();
    上下文.roundRect(明度条.x, 明度条.y, 明度条.宽度, 明度条.高度, 明度条.高度 / 2);
    上下文.fillStyle = 明度渐变;
    上下文.fill();
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 明度thumb宽度 = 8;
    const 明度标记x = 明度条.x + 明度thumb宽度 / 2 + v * (明度条.宽度 - 明度thumb宽度);
    上下文.beginPath();
    上下文.roundRect(明度标记x - 明度thumb宽度 / 2, 明度条.y, 明度thumb宽度, 明度条.高度, 2);
    上下文.fillStyle = "#24292f";
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "明度" || this.拖拽目标 === "明度" ? "#ffffff" : "#c9d1d9";
    上下文.lineWidth = 1.5;
    上下文.stroke();

    const 不透明度条 = this.不透明度条;
    const 当前颜色 = this.拾色器类型 === "填充" ? this.填充颜色 : this.描边颜色;
    const 当前不透明度 = this.拾色器类型 === "填充" ? this.填充不透明度 : this.描边不透明度;
    const [红, 绿, 蓝] = 十六进制转RGB(当前颜色);
    上下文.save();
    上下文.beginPath();
    上下文.roundRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度, 不透明度条.高度 / 2);
    上下文.clip();
    绘制棋盘格(上下文, 不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度);
    const 不透明渐变 = 上下文.createLinearGradient(不透明度条.x, 0, 不透明度条.x + 不透明度条.宽度, 0);
    不透明渐变.addColorStop(0, `rgba(${红}, ${绿}, ${蓝}, 0)`);
    不透明渐变.addColorStop(1, `rgba(${红}, ${绿}, ${蓝}, 1)`);
    上下文.fillStyle = 不透明渐变;
    上下文.fillRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度);
    上下文.restore();
    上下文.beginPath();
    上下文.roundRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度, 不透明度条.高度 / 2);
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 不透明度thumb宽度 = 8;
    const 标记x = 不透明度条.x + 不透明度thumb宽度 / 2 + 当前不透明度 * (不透明度条.宽度 - 不透明度thumb宽度);
    上下文.beginPath();
    上下文.roundRect(标记x - 不透明度thumb宽度 / 2, 不透明度条.y, 不透明度thumb宽度, 不透明度条.高度, 2);
    上下文.fillStyle = "#24292f";
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "不透明度" || this.拖拽目标 === "不透明度" ? "#ffffff" : "#c9d1d9";
    上下文.lineWidth = 1.5;
    上下文.stroke();

    上下文.font = "12px 'Google Sans Code', 'JetBrains Mono', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textBaseline = "middle";
    上下文.textAlign = "left";
    上下文.fillStyle = "#abb4be";
    上下文.fillText("不透明度", 不透明度条.x, 不透明度条.y + 24);
    上下文.textAlign = "right";
    const 百分比 = `${Math.round(当前不透明度 * 100)}`;
    const 单位宽度 = 上下文.measureText("%").width;
    上下文.fillStyle = "#79c0ff";
    上下文.fillText(百分比, 不透明度条.x + 不透明度条.宽度 - 单位宽度 - 1, 不透明度条.y + 24);
    上下文.fillStyle = "#abb4be";
    上下文.fillText("%", 不透明度条.x + 不透明度条.宽度, 不透明度条.y + 24);

    const 颜色代码 = this.描边颜色.toUpperCase();
    上下文.font = "12px 'Google Sans Code', Consolas, monospace";
    上下文.textBaseline = "middle";
    上下文.textAlign = "left";
    const 井号 = "#";
    const 十六进制 = 颜色代码.slice(1);
    const 井号宽 = 上下文.measureText(井号).width;
    const 十六进制宽 = 上下文.measureText(十六进制).width;
    const 起始x = this.拾色器.x + (this.拾色器.宽度 - 井号宽 - 十六进制宽) / 2;
    上下文.fillStyle = "#6e7681";
    上下文.fillText(井号, 起始x, 262);
    上下文.fillStyle = "#abb4be";
    上下文.fillText(十六进制, 起始x + 井号宽, 262);
    上下文.restore();
  }

  绘制() {
    if (!this.画布宽度 || !this.画布高度) return;
    this.ctx.clearRect(0, 0, this.画布宽度, this.画布高度);
    this.ctx.fillStyle = "#0d1117";
    this.ctx.fillRect(0, 0, this.画布宽度, this.画布高度);
    this.绘制形状();
    this.绘制控件区();
    this.绘制拾色器();
    更新SVG代码("线头", [
      ["stroke-linecap", this.线头, { butt: "线头：平", round: "线头：圆", square: "线头：方" }[this.线头]],
      ...(this.描边不透明度 === 1 ? [] : [["stroke-opacity", 格式化不透明度(this.描边不透明度), "描边不透明度"]]),
    ]);
  }
}

new 线头演示();


class 拐角演示 {
  constructor() {
    this.canvas = document.getElementById("cvs-拐角");
    this.ctx = this.canvas.getContext("2d");
    this.描边宽度 = 30;
    this.描边颜色 = "#3f675f";
    this.描边不透明度 = 1;
    this.显示原始路径 = false;
    this.拐角 = "miter";
    this.拾色器打开 = false;
    this.拖拽目标 = null;
    this.悬停目标 = null;
    this.颜色 = this.十六进制转HSV(this.描边颜色);
    this.调整画布 = this.调整画布.bind(this);

    this.调整画布();
    this.绑定事件();
    this.绘制();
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
    this.更新控件布局();
    this.绘制();
  }

  更新控件布局() {
    const 极窄 = this.画布宽度 < 400;
    const 紧凑 = this.画布宽度 < 600;
    const 边距 = 极窄 ? 8 : 紧凑 ? 12 : 20;
    const 间距 = 极窄 ? 4 : 紧凑 ? 8 : 16;
    const 原始路径按钮宽度 = 极窄 ? 48 : 紧凑 ? 64 : 80;
    const 颜色按钮宽度 = 极窄 ? 28 : 紧凑 ? 36 : 40;
    const 字号 = 极窄 ? 10 : 紧凑 ? 12 : 14;
    const 拐角选项 = [
      { 值: "miter", 文本: "尖" },
      { 值: "round", 文本: "圆" },
      { 值: "bevel", 文本: "切" },
    ];
    this.ctx.save();
    this.ctx.font = `${字号}px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif`;
    const 拐角按钮宽度组 = 拐角选项.map((选项) => this.ctx.measureText(选项.文本).width + 20);
    this.ctx.restore();
    const 拐角组宽度 = 拐角按钮宽度组.reduce((总宽度, 宽度) => 总宽度 + 宽度, 0) - 2;
    const 拐角间距 = 50;
    const 固定宽度 = 边距 * 2 + 间距 * 2 + 拐角间距 + 原始路径按钮宽度 + 拐角组宽度 + 颜色按钮宽度;
    const 滑块宽度 = Math.min(230, Math.max(20, this.画布宽度 - 固定宽度));

    this.滑块 = {
      x: 边距,
      y: 42,
      宽度: 滑块宽度,
      高度: 24,
      thumb宽度: 8,
      最小值: 0,
      最大值: 50,
    };
    this.颜色按钮 = {
      x: this.画布宽度 - 边距 - 颜色按钮宽度,
      y: 42,
      宽度: 颜色按钮宽度,
      高度: 24,
    };

    const 滑块右侧 = this.滑块.x + this.滑块.宽度;
    const 按钮组合宽度 = 原始路径按钮宽度 + 拐角间距 + 拐角组宽度;
    const 原始路径按钮x = 滑块右侧 + (this.颜色按钮.x - 滑块右侧 - 按钮组合宽度) / 2;
    this.原始路径按钮 = { x: 原始路径按钮x, y: 36, 宽度: 原始路径按钮宽度, 高度: 32 };
    const 拐角组x = 原始路径按钮x + 原始路径按钮宽度 + 拐角间距;
    this.拐角组 = { x: 拐角组x, 宽度: 拐角组宽度 };
    let 当前x = 拐角组x;
    this.拐角按钮 = 拐角选项.map((选项, 索引) => {
      const 按钮 = { ...选项, x: 当前x, y: 36, 宽度: 拐角按钮宽度组[索引], 高度: 32 };
      当前x += 拐角按钮宽度组[索引] - 1;
      return 按钮;
    });

    const 拾色器宽度 = Math.min(230, this.画布宽度 - 边距 * 2);
    const 拾色器x = this.限制数值(
      this.颜色按钮.x + this.颜色按钮.宽度 - 拾色器宽度,
      边距,
      this.画布宽度 - 边距 - 拾色器宽度,
    );
    this.拾色器 = { x: 拾色器x, y: 76, 宽度: 拾色器宽度, 高度: 196 };
    this.色域 = { x: 拾色器x + 12, y: 88, 宽度: 拾色器宽度 - 24, 高度: 100 };
    this.明度条 = { x: 拾色器x + 12, y: 202, 宽度: 拾色器宽度 - 24, 高度: 12 };
    this.不透明度条 = { x: 拾色器x + 12, y: 224, 宽度: 拾色器宽度 - 24, 高度: 12 };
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

  包含坐标(区域, x, y, 扩展 = 0) {
    return (
      x >= 区域.x - 扩展 &&
      x <= 区域.x + 区域.宽度 + 扩展 &&
      y >= 区域.y - 扩展 &&
      y <= 区域.y + 区域.高度 + 扩展
    );
  }

  获取悬停目标(x, y) {
    if (this.拾色器打开 && this.包含坐标(this.色域, x, y)) return "色域";
    if (this.拾色器打开 && this.包含坐标(this.明度条, x, y, 5)) return "明度";
    if (this.拾色器打开 && this.包含坐标(this.不透明度条, x, y, 5)) return "不透明度";
    if (this.拾色器打开 && this.包含坐标(this.拾色器, x, y)) return "拾色器";
    if (this.包含坐标(this.原始路径按钮, x, y, 4)) return "原始路径";
    if (this.包含坐标(this.颜色按钮, x, y, 4)) return "描边颜色";
    if (this.包含坐标(this.滑块, x, y, 5)) return "描边宽度";
    const 按钮 = this.拐角按钮.findLast((按钮) => this.包含坐标(按钮, x, y, 2));
    return 按钮 ? `拐角-${按钮.值}` : null;
  }

  处理指针按下(事件) {
    const { x, y } = this.获取指针位置(事件);

    if (this.包含坐标(this.颜色按钮, x, y, 4)) {
      this.拾色器打开 = !this.拾色器打开;
      this.绘制();
      return;
    }
    if (this.包含坐标(this.原始路径按钮, x, y, 4)) {
      this.拾色器打开 = false;
      this.显示原始路径 = !this.显示原始路径;
      this.绘制();
      return;
    }
    const 拐角按钮 = this.拐角按钮.findLast((按钮) => this.包含坐标(按钮, x, y, 2));
    if (拐角按钮) {
      this.拾色器打开 = false;
      this.拐角 = 拐角按钮.值;
      this.绘制();
      return;
    }

    if (this.拾色器打开 && this.包含坐标(this.色域, x, y)) {
      this.拖拽目标 = "色域";
      this.更新色域(x, y);
    } else if (this.拾色器打开 && this.包含坐标(this.明度条, x, y, 5)) {
      this.拖拽目标 = "明度";
      this.更新明度(x);
    } else if (this.拾色器打开 && this.包含坐标(this.不透明度条, x, y, 5)) {
      this.拖拽目标 = "不透明度";
      this.更新不透明度(x);
    } else if (this.拾色器打开 && this.包含坐标(this.拾色器, x, y)) {
      return;
    } else if (this.包含坐标(this.滑块, x, y, 5)) {
      this.拾色器打开 = false;
      this.拖拽目标 = "描边宽度";
      this.更新描边宽度(x);
    } else {
      this.拾色器打开 = false;
      this.绘制();
      return;
    }

    事件.preventDefault();
    this.canvas.setPointerCapture(事件.pointerId);
    this.绘制();
  }

  处理指针移动(事件) {
    const { x, y } = this.获取指针位置(事件);

    if (this.拖拽目标 === "描边宽度") {
      this.更新描边宽度(x);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "色域") {
      this.更新色域(x, y);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "明度") {
      this.更新明度(x);
      this.绘制();
      return;
    }
    if (this.拖拽目标 === "不透明度") {
      this.更新不透明度(x);
      this.绘制();
      return;
    }

    const 悬停目标 = this.获取悬停目标(x, y);
    if (悬停目标 !== this.悬停目标) {
      this.悬停目标 = 悬停目标;
      this.绘制();
    }
    if (悬停目标 === "描边宽度" || 悬停目标 === "明度" || 悬停目标 === "不透明度") {
      this.canvas.style.cursor = "ew-resize";
    } else if (悬停目标 === "色域") {
      this.canvas.style.cursor = "crosshair";
    } else if (悬停目标 === "描边颜色" || 悬停目标 === "原始路径" || 悬停目标?.startsWith("拐角-")) {
      this.canvas.style.cursor = "pointer";
    } else {
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    }
  }

  处理指针抬起(事件) {
    if (this.canvas.hasPointerCapture(事件.pointerId)) {
      this.canvas.releasePointerCapture(事件.pointerId);
    }
    this.拖拽目标 = null;
    this.绘制();
  }

  处理指针取消() {
    this.拖拽目标 = null;
    this.悬停目标 = null;
    this.绘制();
  }

  处理指针离开() {
    if (this.拖拽目标 !== null) return;
    this.悬停目标 = null;
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    this.绘制();
  }

  更新描边宽度(x) {
    const 可移动宽度 = this.滑块.宽度 - this.滑块.thumb宽度;
    const 相对位置 = this.限制数值(x - this.滑块.x - this.滑块.thumb宽度 / 2, 0, 可移动宽度);
    this.描边宽度 = Math.round((相对位置 / 可移动宽度) * this.滑块.最大值);
  }

  更新色域(x, y) {
    this.颜色.h = this.限制数值((x - this.色域.x) / this.色域.宽度, 0, 1) * 360;
    this.颜色.s = this.限制数值((y - this.色域.y) / this.色域.高度, 0, 1);
    this.更新描边颜色();
  }

  更新明度(x) {
    this.颜色.v = this.限制数值((x - this.明度条.x) / this.明度条.宽度, 0, 1);
    this.更新描边颜色();
  }

  更新不透明度(x) {
    this.描边不透明度 = this.限制数值((x - this.不透明度条.x) / this.不透明度条.宽度, 0, 1);
  }

  更新描边颜色() {
    this.描边颜色 = this.HSV转十六进制(this.颜色.h, this.颜色.s, this.颜色.v);
  }

  十六进制转HSV(十六进制) {
    const [r, g, b] = [1, 3, 5].map((起始位置) => parseInt(十六进制.slice(起始位置, 起始位置 + 2), 16) / 255);
    const 最大值 = Math.max(r, g, b);
    const 最小值 = Math.min(r, g, b);
    const 差值 = 最大值 - 最小值;
    let h = 0;

    if (差值 !== 0) {
      if (最大值 === r) h = 60 * (((g - b) / 差值) % 6);
      else if (最大值 === g) h = 60 * ((b - r) / 差值 + 2);
      else h = 60 * ((r - g) / 差值 + 4);
    }
    if (h < 0) h += 360;

    return { h, s: 最大值 === 0 ? 0 : 差值 / 最大值, v: 最大值 };
  }

  HSV转十六进制(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let rgb;

    if (h < 60) rgb = [c, x, 0];
    else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c];
    else rgb = [c, 0, x];

    return `#${rgb
      .map((分量) =>
        Math.round((分量 + m) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`;
  }

  创建形状路径组() {
    const 可用高度 = Math.max(1, this.画布高度 - 108);
    const 单元宽度 = this.画布宽度 / 3;
    const 半径 = Math.max(12, Math.min(82, 单元宽度 * 0.28, 可用高度 * 0.16));
    const 中心y = this.画布高度 / 2;
    const 路径组 = [];
    const 正方形宽度 = 半径 * 1.44;
    const 三角形宽度 = Math.sqrt(3) * 半径;
    const 折线宽度 = 半径 * 1.8;
    const 图形总宽度 = 正方形宽度 + 三角形宽度 + 折线宽度;
    const 图形间距 = Math.max(0, (this.画布宽度 - 图形总宽度) / 4);
    const 外侧间距 = 图形间距;

    const 正方形中心x = 外侧间距 + 正方形宽度 / 2;
    const 正方形 = new Path2D();
    const 半边长 = 正方形宽度 / 2;
    正方形.rect(正方形中心x - 半边长, 中心y - 半边长, 半边长 * 2, 半边长 * 2);
    路径组.push(正方形);

    const 三角形中心x = 外侧间距 + 正方形宽度 + 图形间距 + 三角形宽度 / 2;
    const 三角形中心y = 中心y + 半径 / 4;
    const 三角形 = new Path2D();
    三角形.moveTo(三角形中心x, 三角形中心y - 半径);
    三角形.lineTo(三角形中心x + 三角形宽度 / 2, 三角形中心y + 半径 / 2);
    三角形.lineTo(三角形中心x - 三角形宽度 / 2, 三角形中心y + 半径 / 2);
    三角形.closePath();
    路径组.push(三角形);

    const 折线中心x = 外侧间距 + 正方形宽度 + 图形间距 + 三角形宽度 + 图形间距 + 折线宽度 / 2;
    const 折线 = new Path2D();
    const 折线点组 = [
      [-0.9, -0.5],
      [-0.3, 0.55],
      [0.3, -0.55],
      [0.9, 0.5],
    ];
    折线点组.forEach(([x, y], 索引) => {
      const 点x = 折线中心x + x * 半径;
      const 点y = 中心y + y * 半径;
      if (索引 === 0) 折线.moveTo(点x, 点y);
      else 折线.lineTo(点x, 点y);
    });
    路径组.push(折线);
    return 路径组;
  }

  绘制形状() {
    const 上下文 = this.ctx;
    const 路径组 = this.创建形状路径组();
    上下文.save();
    上下文.strokeStyle = this.描边颜色;
    上下文.globalAlpha = this.描边不透明度;
    上下文.lineJoin = this.拐角;
    if (this.描边宽度 > 0) {
      上下文.lineWidth = this.描边宽度;
      路径组.forEach((路径) => 上下文.stroke(路径));
    }
    if (this.显示原始路径) {
      上下文.globalAlpha = 1;
      上下文.strokeStyle = "#f0f6fc";
      上下文.lineWidth = 1;
      路径组.forEach((路径) => 上下文.stroke(路径));
    }
    上下文.restore();
  }

  绘制开关按钮(按钮, 文本, 选中, 悬停, 圆角 = 4) {
    const 上下文 = this.ctx;
    const 字号 = this.画布宽度 < 400 ? 10 : this.画布宽度 < 600 ? 12 : 14;
    上下文.save();
    上下文.beginPath();
    上下文.roundRect(按钮.x, 按钮.y, 按钮.宽度, 按钮.高度, 圆角);
    上下文.fillStyle = 选中 ? "#3f675f" : "#30363d";
    上下文.fill();
    上下文.strokeStyle = 悬停 && !选中 ? "#f0f6fc" : 选中 ? "#63c7b2" : "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();
    上下文.font = `${字号}px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif`;
    上下文.textAlign = "center";
    上下文.textBaseline = "middle";
    上下文.fillStyle = 选中 ? "#f0f6fc" : "#8b949e";
    上下文.fillText(文本, 按钮.x + 按钮.宽度 / 2, 按钮.y + 按钮.高度 / 2 + 1.5);
    上下文.restore();
  }

  绘制颜色按钮() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textAlign = "center";
    上下文.textBaseline = "bottom";
    上下文.fillStyle = this.悬停目标 === "描边颜色" ? "#f0f6fc" : "#abb4be";
    上下文.fillText("描边", this.颜色按钮.x + this.颜色按钮.宽度 / 2, 30);
    上下文.beginPath();
    上下文.roundRect(this.颜色按钮.x, this.颜色按钮.y, this.颜色按钮.宽度, this.颜色按钮.高度, 4);
    上下文.fillStyle = this.描边颜色;
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "描边颜色" || this.拾色器打开 ? "#f0f6fc" : "#6e7681";
    上下文.lineWidth = 1;
    上下文.stroke();
    上下文.restore();
  }

  绘制控件区() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.fillStyle = "#161b22";
    上下文.fillRect(0, 0, this.画布宽度, 84);
    上下文.strokeStyle = "#30363d";
    上下文.lineWidth = 1;
    上下文.beginPath();
    上下文.moveTo(0, 84.5);
    上下文.lineTo(this.画布宽度, 84.5);
    上下文.stroke();

    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textBaseline = "bottom";
    上下文.fillStyle = this.悬停目标 === "描边宽度" ? "#f0f6fc" : "#abb4be";
    上下文.textAlign = "left";
    上下文.fillText(this.画布宽度 < 400 ? "宽度" : "描边宽度", this.滑块.x, 30);
    上下文.textAlign = "right";
    const 数值右侧 = this.滑块.x + this.滑块.宽度;
    const 单位宽度 = 上下文.measureText("px").width;
    上下文.fillStyle = "#8b949e";
    上下文.fillText("px", 数值右侧, 30);
    上下文.fillStyle = "#79c0ff";
    上下文.fillText(`${this.描边宽度}`, 数值右侧 - 单位宽度 - 2, 30);

    const 进度比例 = this.描边宽度 / this.滑块.最大值;
    const thumb中心x =
      this.滑块.x + this.滑块.thumb宽度 / 2 + 进度比例 * (this.滑块.宽度 - this.滑块.thumb宽度);
    上下文.beginPath();
    上下文.roundRect(this.滑块.x, this.滑块.y, this.滑块.宽度, this.滑块.高度, this.滑块.高度 / 2);
    上下文.fillStyle = "#30363d";
    上下文.fill();

    const 进度宽度 = 进度比例 * this.滑块.宽度;
    if (进度宽度 > 0) {
      上下文.save();
      上下文.beginPath();
      上下文.rect(this.滑块.x, this.滑块.y, 进度宽度, this.滑块.高度);
      上下文.clip();
      上下文.globalAlpha = 0.65;
      上下文.fillStyle = "#59a0df";
      上下文.beginPath();
      上下文.roundRect(this.滑块.x, this.滑块.y, this.滑块.宽度, this.滑块.高度, this.滑块.高度 / 2);
      上下文.fill();
      上下文.restore();
    }

    const 滑块激活 = this.悬停目标 === "描边宽度" || this.拖拽目标 === "描边宽度";
    上下文.beginPath();
    上下文.roundRect(
      thumb中心x - this.滑块.thumb宽度 / 2,
      this.滑块.y,
      this.滑块.thumb宽度,
      this.滑块.高度,
      2,
    );
    上下文.fillStyle = 滑块激活 ? "#ffffff" : "#c9d1d9";
    上下文.fill();

    上下文.font = "14px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textAlign = "center";
    上下文.fillStyle = "#abb4be";
    上下文.fillText("拐角", this.拐角组.x + this.拐角组.宽度 / 2, 30);
    上下文.restore();

    this.绘制开关按钮(this.原始路径按钮, "原始路径", this.显示原始路径, this.悬停目标 === "原始路径");
    const 普通按钮 = this.拐角按钮.filter(
      (按钮) => 按钮.值 !== this.拐角 && this.悬停目标 !== `拐角-${按钮.值}`,
    );
    const 选中按钮 = this.拐角按钮.filter(
      (按钮) => 按钮.值 === this.拐角 && this.悬停目标 !== `拐角-${按钮.值}`,
    );
    const 悬停按钮 = this.拐角按钮.filter((按钮) => this.悬停目标 === `拐角-${按钮.值}`);
    const 拐角按钮绘制顺序 = [...普通按钮, ...选中按钮, ...悬停按钮];
    拐角按钮绘制顺序.forEach((按钮) => {
      const 索引 = this.拐角按钮.indexOf(按钮);
      const 圆角 = 索引 === 0 ? [4, 0, 0, 4] : 索引 === 2 ? [0, 4, 4, 0] : 0;
      this.绘制开关按钮(按钮, 按钮.文本, this.拐角 === 按钮.值, this.悬停目标 === `拐角-${按钮.值}`, 圆角);
    });
    this.绘制颜色按钮();
  }

  绘制拾色器() {
    if (!this.拾色器打开) return;

    const 上下文 = this.ctx;
    const { h, s, v } = this.颜色;
    上下文.save();
    上下文.shadowColor = "#000a";
    上下文.shadowBlur = 16;
    上下文.shadowOffsetY = 6;
    上下文.beginPath();
    上下文.roundRect(this.拾色器.x, this.拾色器.y, this.拾色器.宽度, this.拾色器.高度, 8);
    上下文.fillStyle = "#1c2128";
    上下文.fill();
    上下文.shadowColor = "transparent";
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 色相渐变 = 上下文.createLinearGradient(this.色域.x, 0, this.色域.x + this.色域.宽度, 0);
    for (let 索引 = 0; 索引 <= 6; 索引 += 1) {
      色相渐变.addColorStop(索引 / 6, this.HSV转十六进制(索引 * 60, 1, v));
    }
    上下文.fillStyle = 色相渐变;
    上下文.fillRect(this.色域.x, this.色域.y, this.色域.宽度, this.色域.高度);

    const 灰度 = Math.round(v * 255);
    const 饱和度渐变 = 上下文.createLinearGradient(0, this.色域.y, 0, this.色域.y + this.色域.高度);
    饱和度渐变.addColorStop(0, `rgba(${灰度}, ${灰度}, ${灰度}, 1)`);
    饱和度渐变.addColorStop(1, `rgba(${灰度}, ${灰度}, ${灰度}, 0)`);
    上下文.fillStyle = 饱和度渐变;
    上下文.fillRect(this.色域.x, this.色域.y, this.色域.宽度, this.色域.高度);

    const 色域标记x = this.色域.x + (h / 360) * this.色域.宽度;
    const 色域标记y = this.色域.y + s * this.色域.高度;
    上下文.beginPath();
    上下文.arc(色域标记x, 色域标记y, 5, 0, Math.PI * 2);
    上下文.strokeStyle = "#000000";
    上下文.lineWidth = 4;
    上下文.stroke();
    上下文.strokeStyle = "#ffffff";
    上下文.lineWidth = 2;
    上下文.stroke();

    const 明度条 = this.明度条;
    const 明度渐变 = 上下文.createLinearGradient(明度条.x, 0, 明度条.x + 明度条.宽度, 0);
    明度渐变.addColorStop(0, "#000000");
    明度渐变.addColorStop(1, this.HSV转十六进制(h, s, 1));
    上下文.beginPath();
    上下文.roundRect(明度条.x, 明度条.y, 明度条.宽度, 明度条.高度, 明度条.高度 / 2);
    上下文.fillStyle = 明度渐变;
    上下文.fill();
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 明度thumb宽度 = 8;
    const 明度标记x = 明度条.x + 明度thumb宽度 / 2 + v * (明度条.宽度 - 明度thumb宽度);
    上下文.beginPath();
    上下文.roundRect(明度标记x - 明度thumb宽度 / 2, 明度条.y, 明度thumb宽度, 明度条.高度, 2);
    上下文.fillStyle = "#24292f";
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "明度" || this.拖拽目标 === "明度" ? "#ffffff" : "#c9d1d9";
    上下文.lineWidth = 1.5;
    上下文.stroke();

    const 不透明度条 = this.不透明度条;
    const 当前颜色 = this.拾色器类型 === "填充" ? this.填充颜色 : this.描边颜色;
    const 当前不透明度 = this.拾色器类型 === "填充" ? this.填充不透明度 : this.描边不透明度;
    const [红, 绿, 蓝] = 十六进制转RGB(当前颜色);
    上下文.save();
    上下文.beginPath();
    上下文.roundRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度, 不透明度条.高度 / 2);
    上下文.clip();
    绘制棋盘格(上下文, 不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度);
    const 不透明渐变 = 上下文.createLinearGradient(不透明度条.x, 0, 不透明度条.x + 不透明度条.宽度, 0);
    不透明渐变.addColorStop(0, `rgba(${红}, ${绿}, ${蓝}, 0)`);
    不透明渐变.addColorStop(1, `rgba(${红}, ${绿}, ${蓝}, 1)`);
    上下文.fillStyle = 不透明渐变;
    上下文.fillRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度);
    上下文.restore();
    上下文.beginPath();
    上下文.roundRect(不透明度条.x, 不透明度条.y, 不透明度条.宽度, 不透明度条.高度, 不透明度条.高度 / 2);
    上下文.strokeStyle = "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    const 不透明度thumb宽度 = 8;
    const 标记x = 不透明度条.x + 不透明度thumb宽度 / 2 + 当前不透明度 * (不透明度条.宽度 - 不透明度thumb宽度);
    上下文.beginPath();
    上下文.roundRect(标记x - 不透明度thumb宽度 / 2, 不透明度条.y, 不透明度thumb宽度, 不透明度条.高度, 2);
    上下文.fillStyle = "#24292f";
    上下文.fill();
    上下文.strokeStyle = this.悬停目标 === "不透明度" || this.拖拽目标 === "不透明度" ? "#ffffff" : "#c9d1d9";
    上下文.lineWidth = 1.5;
    上下文.stroke();

    上下文.font = "12px 'Google Sans Code', 'JetBrains Mono', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textBaseline = "middle";
    上下文.textAlign = "left";
    上下文.fillStyle = "#abb4be";
    上下文.fillText("不透明度", 不透明度条.x, 不透明度条.y + 24);
    上下文.textAlign = "right";
    const 百分比 = `${Math.round(当前不透明度 * 100)}`;
    const 单位宽度 = 上下文.measureText("%").width;
    上下文.fillStyle = "#79c0ff";
    上下文.fillText(百分比, 不透明度条.x + 不透明度条.宽度 - 单位宽度 - 1, 不透明度条.y + 24);
    上下文.fillStyle = "#abb4be";
    上下文.fillText("%", 不透明度条.x + 不透明度条.宽度, 不透明度条.y + 24);

    const 颜色代码 = this.描边颜色.toUpperCase();
    上下文.font = "12px 'Google Sans Code', Consolas, monospace";
    上下文.textBaseline = "middle";
    上下文.textAlign = "left";
    const 井号 = "#";
    const 十六进制 = 颜色代码.slice(1);
    const 井号宽 = 上下文.measureText(井号).width;
    const 十六进制宽 = 上下文.measureText(十六进制).width;
    const 起始x = this.拾色器.x + (this.拾色器.宽度 - 井号宽 - 十六进制宽) / 2;
    上下文.fillStyle = "#6e7681";
    上下文.fillText(井号, 起始x, 262);
    上下文.fillStyle = "#abb4be";
    上下文.fillText(十六进制, 起始x + 井号宽, 262);
    上下文.restore();
  }

  绘制() {
    if (!this.画布宽度 || !this.画布高度) return;
    this.ctx.clearRect(0, 0, this.画布宽度, this.画布高度);
    this.ctx.fillStyle = "#0d1117";
    this.ctx.fillRect(0, 0, this.画布宽度, this.画布高度);
    this.绘制形状();
    this.绘制控件区();
    this.绘制拾色器();
    更新SVG代码("拐角", [
      [
        "stroke-linejoin",
        this.拐角,
        { miter: "拐角：尖", round: "拐角：圆", bevel: "拐角：切" }[this.拐角],
      ],
      ...(this.描边不透明度 === 1 ? [] : [["stroke-opacity", 格式化不透明度(this.描边不透明度), "描边不透明度"]]),
    ]);
  }
}

new 拐角演示();
