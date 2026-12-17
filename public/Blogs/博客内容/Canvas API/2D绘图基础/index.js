class CanvasDrawer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;
    this.config = {
      points: [
        { x: 100, y: 100 },
        { x: 300, y: 250 },
        { x: 440, y: 40 },
        { x: 640, y: 350 },
      ],
      point: {
        radius: 6,
        hoverRadius: 9,
        hitTolerance: 7,
      },
      label: {
        offsetX: -40,
        offsetY: -20,
        font: "14px 'Google Sans Code', 'Consolas', monospace",
      },
      code: {
        leftPadding: 16,
        bottomPadding: 16,
        lineHeight: 24,
        font: "14px 'Google Sans Code', 'Consolas', monospace",
      },
      colors: {
        background: "rgba(0, 0, 0, 0)",
        lineStroke: "lightskyblue",
        pointFill: "transparent",
        pointHoverFill: "#ffd166",
        pointStroke: "transparent",
        number: "#ffd166",
        comma: "#8b949e",
        dot: "#8b949e",
        bracket: "#7ee787",
        semicolon: "silver",
        normalText: "#e6edf3",
        functionName: "#79c0ff",
      },
    };

    this.points = this.config.points.map((point) => ({ ...point }));
    this.hoveredPointIndex = -1;
    this.draggingPointIndex = -1;

    this.setupCanvas();
    this.bindEvents();
    this.render();
  }

  setupCanvas() {
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(this.dpr, this.dpr);
  }

  bindEvents() {
    this.canvas.addEventListener("mousemove", (event) => this.handleMouseMove(event));
    this.canvas.addEventListener("mousedown", (event) => this.handleMouseDown(event));
    this.canvas.addEventListener("mouseup", () => this.handleMouseUp());
    this.canvas.addEventListener("mouseleave", () => this.handleMouseLeave());
    window.addEventListener("mouseup", () => this.handleMouseUp());
    window.addEventListener("resize", () => {
      this.setupCanvas();
      this.render();
    });
  }

  getMousePosition(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * this.canvas.offsetWidth) / rect.width,
      y: ((event.clientY - rect.top) * this.canvas.offsetHeight) / rect.height,
    };
  }

  findPointIndexByPosition(x, y) {
    const { point } = this.config;
    const maxDistance = point.radius + point.hitTolerance;

    for (let index = this.points.length - 1; index >= 0; index -= 1) {
      const pointItem = this.points[index];
      const dx = x - pointItem.x;
      const dy = y - pointItem.y;
      if (Math.hypot(dx, dy) <= maxDistance) {
        return index;
      }
    }

    return -1;
  }

  handleMouseMove(event) {
    const { x, y } = this.getMousePosition(event);

    if (this.draggingPointIndex !== -1) {
      this.points[this.draggingPointIndex].x = x;
      this.points[this.draggingPointIndex].y = y;
      this.hoveredPointIndex = this.draggingPointIndex;
      this.canvas.style.cursor = "grabbing";
      this.render();
      return;
    }

    const hitIndex = this.findPointIndexByPosition(x, y);
    this.hoveredPointIndex = hitIndex;
    this.canvas.style.cursor = hitIndex === -1 ? "default" : "pointer";
    this.render();
  }

  handleMouseDown(event) {
    const { x, y } = this.getMousePosition(event);
    const hitIndex = this.findPointIndexByPosition(x, y);

    if (hitIndex !== -1) {
      this.draggingPointIndex = hitIndex;
      this.hoveredPointIndex = hitIndex;
      this.canvas.style.cursor = "grabbing";
      this.render();
    }
  }

  handleMouseUp() {
    if (this.draggingPointIndex !== -1) {
      this.draggingPointIndex = -1;
      this.canvas.style.cursor = this.hoveredPointIndex === -1 ? "default" : "pointer";
      this.render();
    }
  }

  handleMouseLeave() {
    if (this.draggingPointIndex === -1) {
      this.hoveredPointIndex = -1;
    }
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    this.render();
  }

  render() {
    const width = this.canvas.offsetWidth;
    const height = this.canvas.offsetHeight;
    const { colors } = this.config;

    this.ctx.clearRect(0, 0, width, height);
    this.ctx.fillStyle = colors.background;
    this.ctx.fillRect(0, 0, width, height);

    this.drawPolyline();
    this.drawPoints();
    this.drawCodePreview();
  }

  drawPolyline() {
    const { lineStroke } = this.config.colors;
    const lineWidth = 2;

    this.ctx.beginPath();
    this.ctx.moveTo(this.points[0].x, this.points[0].y);
    for (let index = 1; index < this.points.length; index += 1) {
      this.ctx.lineTo(this.points[index].x, this.points[index].y);
    }
    this.ctx.strokeStyle = lineStroke;
    this.ctx.lineWidth = lineWidth;
    this.ctx.stroke();
  }

  drawPoints() {
    const { point, colors } = this.config;

    this.points.forEach((pointItem, index) => {
      const isHovered = index === this.hoveredPointIndex;
      const radius = isHovered ? point.hoverRadius : point.radius;
      const fillStyle = isHovered ? colors.pointHoverFill : colors.pointFill;

      this.ctx.beginPath();
      this.ctx.arc(pointItem.x, pointItem.y, radius, 0, 2 * Math.PI);
      this.ctx.fillStyle = fillStyle;
      this.ctx.fill();
    });
  }

  drawCodePreview() {
    const { code, colors } = this.config;
    const roundedPoints = this.points.map((pointItem) => ({
      x: Math.round(pointItem.x),
      y: Math.round(pointItem.y),
    }));

    const lines = [
      [
        { text: "ctx", color: colors.normalText },
        { text: ".", color: colors.dot },
        { text: "moveTo", color: colors.functionName },
        { text: "(", color: colors.bracket },
        { text: `${roundedPoints[0].x}`, color: colors.number },
        { text: ",", color: colors.comma },
        { text: ` ${roundedPoints[0].y}`, color: colors.number },
        { text: ")", color: colors.bracket },
        { text: ";", color: colors.semicolon },
      ],
      [
        { text: "ctx", color: colors.normalText },
        { text: ".", color: colors.dot },
        { text: "lineTo", color: colors.functionName },
        { text: "(", color: colors.bracket },
        { text: `${roundedPoints[1].x}`, color: colors.number },
        { text: ",", color: colors.comma },
        { text: ` ${roundedPoints[1].y}`, color: colors.number },
        { text: ")", color: colors.bracket },
        { text: ";", color: colors.semicolon },
      ],
      [
        { text: "ctx", color: colors.normalText },
        { text: ".", color: colors.dot },
        { text: "lineTo", color: colors.functionName },
        { text: "(", color: colors.bracket },
        { text: `${roundedPoints[2].x}`, color: colors.number },
        { text: ",", color: colors.comma },
        { text: ` ${roundedPoints[2].y}`, color: colors.number },
        { text: ")", color: colors.bracket },
        { text: ";", color: colors.semicolon },
      ],
      [
        { text: "ctx", color: colors.normalText },
        { text: ".", color: colors.dot },
        { text: "lineTo", color: colors.functionName },
        { text: "(", color: colors.bracket },
        { text: `${roundedPoints[3].x}`, color: colors.number },
        { text: ",", color: colors.comma },
        { text: ` ${roundedPoints[3].y}`, color: colors.number },
        { text: ")", color: colors.bracket },
        { text: ";", color: colors.semicolon },
      ],
    ];

    const codeTop = this.canvas.offsetHeight - code.bottomPadding - code.lineHeight * lines.length;

    this.ctx.font = code.font;
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "middle";

    lines.forEach((tokens, index) => {
      const y = codeTop + code.lineHeight * index + code.lineHeight / 2;
      this.drawTokenLine(code.leftPadding, y, tokens);
    });
  }

  drawTokenLine(startX, y, tokens) {
    let currentX = startX;

    tokens.forEach((token) => {
      this.ctx.fillStyle = token.color;
      this.ctx.fillText(token.text, currentX, y);
      currentX += this.ctx.measureText(token.text).width;
    });
  }
}

// 创建Canvas绘制器实例并绘制直线
new CanvasDrawer("canvas-直线");

class 弧线演示 {
  constructor() {
    this.canvas = document.getElementById("canvas-arcTo");
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;
    this.坐标 = [];
    this.圆弧颜色 = ["#79c0ff", "#7ee787", "#ffa657"];
    this.悬停坐标索引 = -1;
    this.拖拽坐标索引 = -1;
    this.悬停滑块索引 = -1;
    this.拖拽滑块索引 = -1;
    this.显示辅助圆 = false;
    this.悬停辅助圆按钮 = false;
    this.辅助圆按钮 = {
      宽度: 72,
      高度: 34,
      右边距: 16,
      下边距: 16,
    };
    this.滑块 = [40, 40, 40].map((数值, 索引) => ({
      x: 16,
      y: 32 + 索引 * 59,
      宽度: 150,
      高度: 24,
      轨道高度: 24,
      thumb宽度: 8,
      thumb高度: 24,
      最小值: 0,
      最大值: 100,
      数值,
    }));

    this.初始化画布();
    this.绑定事件();
    this.绘制();
  }

  初始化画布() {
    const 旧宽度 = this.画布宽度;
    const 旧高度 = this.画布高度;
    this.画布宽度 = this.canvas.offsetWidth;
    this.画布高度 = this.canvas.offsetHeight;
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.画布宽度 * this.dpr;
    this.canvas.height = this.画布高度 * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.辅助圆按钮.x = this.画布宽度 - this.辅助圆按钮.宽度 - this.辅助圆按钮.右边距;
    this.辅助圆按钮.y = this.画布高度 - this.辅助圆按钮.高度 - this.辅助圆按钮.下边距;

    if (this.坐标.length === 0) {
      const 位置比例 = [
        [0.15, 0.58],
        [0.37, 0.23],
        [0.51, 0.75],
        [0.67, 0.38],
        [0.87, 0.72],
      ];
      this.坐标 = 位置比例.map(([x, y]) => ({ x: x * this.画布宽度, y: y * this.画布高度 }));
      return;
    }

    const 水平比例 = this.画布宽度 / 旧宽度;
    const 垂直比例 = this.画布高度 / 旧高度;
    this.坐标.forEach((点) => {
      点.x *= 水平比例;
      点.y *= 垂直比例;
    });
  }

  绑定事件() {
    this.canvas.addEventListener("pointerdown", (事件) => this.处理指针按下(事件));
    this.canvas.addEventListener("pointermove", (事件) => this.处理指针移动(事件));
    this.canvas.addEventListener("pointerup", (事件) => this.处理指针抬起(事件));
    this.canvas.addEventListener("pointercancel", () => this.处理指针取消());
    this.canvas.addEventListener("pointerleave", () => this.处理指针离开());
    window.addEventListener("resize", () => {
      this.初始化画布();
      this.绘制();
    });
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

  获取坐标索引(x, y) {
    for (let 索引 = this.坐标.length - 1; 索引 >= 0; 索引 -= 1) {
      const 点 = this.坐标[索引];
      if (Math.hypot(x - 点.x, y - 点.y) <= 13) {
        return 索引;
      }
    }
    return -1;
  }

  获取滑块索引(x, y) {
    return this.滑块.findIndex(
      (滑块) => x >= 滑块.x && x <= 滑块.x + 滑块.宽度 && y >= 滑块.y && y <= 滑块.y + 滑块.高度,
    );
  }

  是否在辅助圆按钮内(x, y) {
    const 按钮 = this.辅助圆按钮;
    return x >= 按钮.x && x <= 按钮.x + 按钮.宽度 && y >= 按钮.y && y <= 按钮.y + 按钮.高度;
  }

  获取thumb中心x(滑块) {
    const 比例 = (滑块.数值 - 滑块.最小值) / (滑块.最大值 - 滑块.最小值);
    return 滑块.x + 滑块.thumb宽度 / 2 + 比例 * (滑块.宽度 - 滑块.thumb宽度);
  }

  更新滑块数值(索引, x) {
    const 滑块 = this.滑块[索引];
    const 可移动宽度 = 滑块.宽度 - 滑块.thumb宽度;
    const 相对位置 = this.限制数值(x - 滑块.x - 滑块.thumb宽度 / 2, 0, 可移动宽度);
    滑块.数值 = Math.round(滑块.最小值 + (相对位置 / 可移动宽度) * (滑块.最大值 - 滑块.最小值));
  }

  处理指针按下(事件) {
    const { x, y } = this.获取指针位置(事件);

    if (this.是否在辅助圆按钮内(x, y)) {
      事件.preventDefault();
      this.显示辅助圆 = !this.显示辅助圆;
      this.悬停辅助圆按钮 = true;
      this.悬停滑块索引 = -1;
      this.悬停坐标索引 = -1;
      this.canvas.style.cursor = "pointer";
      this.绘制();
      return;
    }

    const 滑块索引 = this.获取滑块索引(x, y);
    const 坐标索引 = 滑块索引 === -1 ? this.获取坐标索引(x, y) : -1;

    if (滑块索引 === -1 && 坐标索引 === -1) {
      return;
    }

    事件.preventDefault();
    this.canvas.setPointerCapture(事件.pointerId);
    this.悬停滑块索引 = 滑块索引;
    this.拖拽滑块索引 = 滑块索引;
    this.悬停坐标索引 = 坐标索引;
    this.拖拽坐标索引 = 坐标索引;

    if (滑块索引 !== -1) {
      this.更新滑块数值(滑块索引, x);
      this.canvas.style.cursor = "ew-resize";
    } else {
      this.canvas.style.cursor = "grabbing";
    }
    this.绘制();
  }

  处理指针移动(事件) {
    const { x, y } = this.获取指针位置(事件);

    if (this.拖拽滑块索引 !== -1) {
      this.更新滑块数值(this.拖拽滑块索引, x);
      this.绘制();
      return;
    }

    if (this.拖拽坐标索引 !== -1) {
      const 点 = this.坐标[this.拖拽坐标索引];
      点.x = this.限制数值(x, 0, this.画布宽度);
      点.y = this.限制数值(y, 0, this.画布高度);
      this.绘制();
      return;
    }

    this.悬停辅助圆按钮 = this.是否在辅助圆按钮内(x, y);
    this.悬停滑块索引 = this.悬停辅助圆按钮 ? -1 : this.获取滑块索引(x, y);
    this.悬停坐标索引 = this.悬停滑块索引 === -1 && !this.悬停辅助圆按钮 ? this.获取坐标索引(x, y) : -1;
    if (this.悬停辅助圆按钮) {
      this.canvas.style.cursor = "pointer";
    } else if (this.悬停滑块索引 !== -1) {
      this.canvas.style.cursor = "ew-resize";
    } else if (this.悬停坐标索引 !== -1) {
      this.canvas.style.cursor = "pointer";
    } else {
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    }
    this.绘制();
  }

  处理指针抬起(事件) {
    const { x, y } = this.获取指针位置(事件);
    if (this.canvas.hasPointerCapture(事件.pointerId)) {
      this.canvas.releasePointerCapture(事件.pointerId);
    }
    this.拖拽滑块索引 = -1;
    this.拖拽坐标索引 = -1;
    this.悬停辅助圆按钮 = this.是否在辅助圆按钮内(x, y);
    this.悬停滑块索引 = this.悬停辅助圆按钮 ? -1 : this.获取滑块索引(x, y);
    this.悬停坐标索引 = this.悬停滑块索引 === -1 && !this.悬停辅助圆按钮 ? this.获取坐标索引(x, y) : -1;
    if (this.悬停辅助圆按钮) {
      this.canvas.style.cursor = "pointer";
    } else if (this.悬停滑块索引 !== -1) {
      this.canvas.style.cursor = "ew-resize";
    } else {
      this.canvas.style.cursor = this.悬停坐标索引 === -1 ? "default" : "pointer";
    }
    this.绘制();
  }

  处理指针取消() {
    this.拖拽滑块索引 = -1;
    this.拖拽坐标索引 = -1;
    this.悬停滑块索引 = -1;
    this.悬停坐标索引 = -1;
    this.悬停辅助圆按钮 = false;
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    this.绘制();
  }

  处理指针离开() {
    if (this.拖拽滑块索引 === -1 && this.拖拽坐标索引 === -1) {
      this.悬停滑块索引 = -1;
      this.悬停坐标索引 = -1;
      this.悬停辅助圆按钮 = false;
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
      this.绘制();
    }
  }

  计算圆弧(索引) {
    let 起点 = this.坐标[0];

    for (let 当前索引 = 0; 当前索引 <= 索引; 当前索引 += 1) {
      const 顶点 = this.坐标[当前索引 + 1];
      const 终点 = this.坐标[当前索引 + 2];
      const 向量1 = { x: 起点.x - 顶点.x, y: 起点.y - 顶点.y };
      const 向量2 = { x: 终点.x - 顶点.x, y: 终点.y - 顶点.y };
      const 长度1 = Math.hypot(向量1.x, 向量1.y);
      const 长度2 = Math.hypot(向量2.x, 向量2.y);

      if (长度1 < 0.001 || 长度2 < 0.001) {
        if (当前索引 === 索引) {
          return null;
        }
        起点 = 顶点;
        continue;
      }

      const 单位向量1 = { x: 向量1.x / 长度1, y: 向量1.y / 长度1 };
      const 单位向量2 = { x: 向量2.x / 长度2, y: 向量2.y / 长度2 };
      const 点积 = this.限制数值(单位向量1.x * 单位向量2.x + 单位向量1.y * 单位向量2.y, -1, 1);
      const 夹角 = Math.acos(点积);

      if (夹角 < 0.001 || Math.PI - 夹角 < 0.001) {
        if (当前索引 === 索引) {
          return null;
        }
        起点 = 顶点;
        continue;
      }

      const 半径 = this.滑块[当前索引].数值;
      const 切线距离 = 半径 / Math.tan(夹角 / 2);
      const 圆心距离 = 半径 / Math.sin(夹角 / 2);
      const 角平分线 = { x: 单位向量1.x + 单位向量2.x, y: 单位向量1.y + 单位向量2.y };
      const 角平分线长度 = Math.hypot(角平分线.x, 角平分线.y);
      const 圆弧 = {
        圆心: {
          x: 顶点.x + (角平分线.x / 角平分线长度) * 圆心距离,
          y: 顶点.y + (角平分线.y / 角平分线长度) * 圆心距离,
        },
        切点1: { x: 顶点.x + 单位向量1.x * 切线距离, y: 顶点.y + 单位向量1.y * 切线距离 },
        切点2: { x: 顶点.x + 单位向量2.x * 切线距离, y: 顶点.y + 单位向量2.y * 切线距离 },
        半径,
      };

      if (当前索引 === 索引) {
        return 圆弧;
      }
      起点 = 圆弧.切点2;
    }

    return null;
  }

  绘制() {
    this.ctx.clearRect(0, 0, this.画布宽度, this.画布高度);
    if (this.悬停坐标索引 !== -1 || this.悬停滑块索引 !== -1) {
      this.绘制折线();
    }
    if (this.显示辅助圆 && this.悬停滑块索引 !== -1) {
      this.绘制圆弧辅助线(this.悬停滑块索引);
    }
    this.绘制圆弧();
    this.绘制坐标();
    this.绘制滑块区域();
    this.绘制代码();
    this.绘制辅助圆按钮();
  }

  绘制折线() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.beginPath();
    上下文.moveTo(this.坐标[0].x, this.坐标[0].y);
    this.坐标.slice(1).forEach((点) => 上下文.lineTo(点.x, 点.y));
    上下文.strokeStyle = "rgba(139, 148, 158, 0.55)";
    上下文.lineWidth = 1.5;
    上下文.setLineDash([5, 5]);
    上下文.stroke();
    上下文.restore();
  }

  绘制圆弧() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.lineWidth = 3;
    上下文.lineCap = "round";
    上下文.lineJoin = "round";
    上下文.strokeStyle = "silver";
    上下文.beginPath();
    上下文.moveTo(this.坐标[0].x, this.坐标[0].y);

    for (let 索引 = 0; 索引 < 3; 索引 += 1) {
      const 顶点 = this.坐标[索引 + 1];
      const 终点 = this.坐标[索引 + 2];
      上下文.arcTo(顶点.x, 顶点.y, 终点.x, 终点.y, this.滑块[索引].数值);
    }

    const 终点 = this.坐标[this.坐标.length - 1];
    上下文.lineTo(终点.x, 终点.y);
    上下文.stroke();
    上下文.restore();
  }

  创建代码行(函数名, 参数组) {
    const 片段组 = [
      { 文本: "ctx", 颜色: "#e6edf3" },
      { 文本: ".", 颜色: "#8b949e" },
      { 文本: 函数名, 颜色: "#79c0ff" },
      { 文本: "(", 颜色: "#7ee787" },
    ];
    参数组.forEach((参数, 索引) => {
      if (索引 > 0) {
        片段组.push({ 文本: ", ", 颜色: "#8b949e" });
      }
      片段组.push({ 文本: `${参数}`, 颜色: "#ffd166" });
    });
    片段组.push({ 文本: ")", 颜色: "#7ee787" }, { 文本: ";", 颜色: "silver" });
    return 片段组;
  }

  绘制代码() {
    const 坐标 = this.坐标.map((点) => ({ x: Math.round(点.x), y: Math.round(点.y) }));
    const 代码行组 = [
      this.创建代码行("moveTo", [坐标[0].x, 坐标[0].y]),
      this.创建代码行("arcTo", [坐标[1].x, 坐标[1].y, 坐标[2].x, 坐标[2].y, this.滑块[0].数值]),
      this.创建代码行("arcTo", [坐标[2].x, 坐标[2].y, 坐标[3].x, 坐标[3].y, this.滑块[1].数值]),
      this.创建代码行("arcTo", [坐标[3].x, 坐标[3].y, 坐标[4].x, 坐标[4].y, this.滑块[2].数值]),
      this.创建代码行("lineTo", [坐标[4].x, 坐标[4].y]),
    ];
    const 上下文 = this.ctx;
    const 行高 = 22;
    上下文.save();
    上下文.font = "14px 'Google Sans Code', Consolas, monospace";
    上下文.textAlign = "left";
    上下文.textBaseline = "middle";

    代码行组.forEach((片段组, 行索引) => {
      const y = this.画布高度 - 22 - (代码行组.length - 1 - 行索引) * 行高;
      let 当前x = 16;
      片段组.forEach((片段) => {
        上下文.fillStyle = 片段.颜色;
        上下文.fillText(片段.文本, 当前x, y);
        当前x += 上下文.measureText(片段.文本).width;
      });
    });
    上下文.restore();
  }

  绘制圆弧辅助线(索引) {
    const 圆弧 = this.计算圆弧(索引);
    if (!圆弧) {
      return;
    }

    const 上下文 = this.ctx;
    const 颜色 = this.圆弧颜色[索引];
    上下文.save();
    上下文.globalAlpha = 0.5;
    上下文.strokeStyle = 颜色;
    上下文.fillStyle = 颜色;
    上下文.lineWidth = 2;

    上下文.beginPath();
    上下文.arc(圆弧.圆心.x, 圆弧.圆心.y, 圆弧.半径, 0, Math.PI * 2);
    上下文.stroke();

    上下文.setLineDash([7, 6]);
    上下文.beginPath();
    上下文.moveTo(圆弧.圆心.x, 圆弧.圆心.y);
    上下文.lineTo(圆弧.切点1.x, 圆弧.切点1.y);
    上下文.moveTo(圆弧.圆心.x, 圆弧.圆心.y);
    上下文.lineTo(圆弧.切点2.x, 圆弧.切点2.y);
    上下文.stroke();

    上下文.setLineDash([]);
    上下文.beginPath();
    上下文.arc(圆弧.圆心.x, 圆弧.圆心.y, 3, 0, Math.PI * 2);
    上下文.fill();
    上下文.restore();
  }

  绘制辅助圆按钮() {
    const 上下文 = this.ctx;
    const 按钮 = this.辅助圆按钮;

    上下文.save();
    上下文.beginPath();
    上下文.roundRect(按钮.x, 按钮.y, 按钮.宽度, 按钮.高度, 6);
    上下文.fillStyle = this.显示辅助圆 ? "#3b6ba6" : this.悬停辅助圆按钮 ? "#30363d" : "#21262d";
    上下文.fill();
    上下文.strokeStyle = this.显示辅助圆 ? "#79c0ff" : this.悬停辅助圆按钮 ? "#8b949e" : "#484f58";
    上下文.lineWidth = 1;
    上下文.stroke();

    上下文.font = "13px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    上下文.textAlign = "center";
    上下文.textBaseline = "middle";
    上下文.fillStyle = this.显示辅助圆 ? "#ffffff" : this.悬停辅助圆按钮 ? "#ccc" : "#aaa";
    上下文.fillText("辅助圆", 按钮.x + 按钮.宽度 / 2, 按钮.y + 按钮.高度 / 2 + 2);
    上下文.restore();
  }

  绘制坐标() {
    const 上下文 = this.ctx;
    this.坐标.forEach((点, 索引) => {
      const 悬停 = 索引 === this.悬停坐标索引;
      上下文.save();
      上下文.beginPath();
      上下文.arc(点.x, 点.y, 悬停 ? 9 : 6, 0, Math.PI * 2);
      上下文.fillStyle = 悬停 ? "#ffd166" : "#222";
      上下文.strokeStyle = 悬停 ? "#ffd166" : "#e6edf3";
      上下文.lineWidth = 2;
      上下文.fill();
      上下文.stroke();

      const 下一个点 = this.坐标[索引 + 1];
      const 纵向趋势 = 下一个点 ? 下一个点.y - 点.y : 点.y - this.坐标[索引 - 1].y;
      const 标签y = 纵向趋势 >= 0 ? 点.y - 18 : 点.y + 22;
      const 高亮序号 =
        this.悬停滑块索引 !== -1 && 索引 >= this.悬停滑块索引 && 索引 <= this.悬停滑块索引 + 2;
      上下文.font = "13px 'Google Sans Code', 'Consolas', monospace";
      上下文.textAlign = "center";
      上下文.textBaseline = "middle";
      上下文.fillStyle = 高亮序号 ? "greenyellow" : "#68a";
      上下文.fillText(`${索引 + 1}`, 点.x, 标签y);
      上下文.restore();
    });
  }

  绘制滑块区域() {
    const 上下文 = this.ctx;
    上下文.save();
    上下文.beginPath();

    this.滑块.forEach((滑块, 索引) => {
      const 激活 = 索引 === this.悬停滑块索引 || 索引 === this.拖拽滑块索引;
      const 轨道y = 滑块.y + (滑块.高度 - 滑块.轨道高度) / 2;
      const thumb中心x = this.获取thumb中心x(滑块);

      上下文.font = "12px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
      上下文.textBaseline = "bottom";
      上下文.textAlign = "left";
      const 文字颜色 = 激活 ? "#f0f6fc" : "#abb4be";
      const 标点颜色 = "#8b949e";
      const 数字颜色 = this.圆弧颜色[索引];
      const 标签片段 = [
        { 文本: "弧线", 颜色: 文字颜色 },
        { 文本: "：", 颜色: 标点颜色 },
        { 文本: `${索引 + 1}`, 颜色: 数字颜色 },
        { 文本: "-", 颜色: 标点颜色 },
        { 文本: `${索引 + 2}`, 颜色: 数字颜色 },
        { 文本: "-", 颜色: 标点颜色 },
        { 文本: `${索引 + 3}`, 颜色: 数字颜色 },
      ];
      let 标签x = 滑块.x;
      标签片段.forEach((片段, 片段索引) => {
        上下文.fillStyle = 片段.颜色;
        上下文.fillText(片段.文本, 标签x, 滑块.y - 6);
        标签x += 上下文.measureText(片段.文本).width;
        if (片段.文本 === "-" || 标签片段[片段索引 + 1]?.文本 === "-") {
          标签x += 2;
        }
      });
      上下文.font = "12px 'Google Sans Code', Consolas, monospace";
      上下文.textAlign = "right";
      上下文.fillStyle = 数字颜色;
      上下文.fillText(`${滑块.数值}`, 滑块.x + 滑块.宽度, 滑块.y - 6);

      上下文.beginPath();
      上下文.roundRect(滑块.x, 轨道y, 滑块.宽度, 滑块.轨道高度, 滑块.轨道高度 / 2);
      上下文.fillStyle = "#30363d";
      上下文.fill();

      const 进度比例 = (滑块.数值 - 滑块.最小值) / (滑块.最大值 - 滑块.最小值);
      const 进度宽度 = this.限制数值(进度比例 * 滑块.宽度, 0, 滑块.宽度);
      if (进度宽度 > 0) {
        上下文.save();
        上下文.beginPath();
        上下文.rect(滑块.x, 轨道y, 进度宽度, 滑块.轨道高度);
        上下文.clip();
        上下文.globalAlpha = 0.65;
        上下文.fillStyle = "#59a0df";
        上下文.beginPath();
        上下文.roundRect(滑块.x, 轨道y, 滑块.宽度, 滑块.轨道高度, 滑块.轨道高度 / 2);
        上下文.fill();
        上下文.restore();
      }

      上下文.beginPath();
      上下文.roundRect(
        thumb中心x - 滑块.thumb宽度 / 2,
        滑块.y/*  + (滑块.高度 - 滑块.thumb高度) / 2 */,
        滑块.thumb宽度,
        滑块.thumb高度,
        2,
      );
      上下文.fillStyle = 激活 ? "#ffffff" : "#c9d1d9";
      上下文.fill();
    });
    上下文.restore();
  }
}

new 弧线演示();

const canvas_矩形说明 = document.getElementById("canvas-矩形说明");
const canvasWidthIndicator = document.querySelector(".canvas-width");
const canvasHeightIndicator = document.querySelector(".canvas-height");
const widthNum = document.querySelector(".canvas-width .num");
const heightNum = document.querySelector(".canvas-height .num");
if (widthNum) widthNum.textContent = canvas_矩形说明.offsetWidth;
if (heightNum) heightNum.textContent = canvas_矩形说明.offsetHeight;
canvasWidthIndicator.style.left = `${canvas_矩形说明.offsetLeft + canvas_矩形说明.offsetWidth / 2}px`;
canvasHeightIndicator.style.left = `${canvas_矩形说明.offsetLeft + 5}px`;
const rectXIndicator = document.querySelector(".rect-x-indicator");
const rectYIndicator = document.querySelector(".rect-y-indicator");
const rectXIndicatorNum = rectXIndicator.querySelector(".num");
const rectYIndicatorNum = rectYIndicator.querySelector(".num");
const dpr_1 = window.devicePixelRatio || 1;
canvas_矩形说明.width = canvas_矩形说明.offsetWidth * dpr_1;
canvas_矩形说明.height = canvas_矩形说明.offsetHeight * dpr_1;
const ctx_1 = canvas_矩形说明.getContext("2d");
ctx_1.setTransform(1, 0, 0, 1, 0, 0); // 重置变换
ctx_1.scale(dpr_1, dpr_1);

const canvas_矩形说明_W = canvas_矩形说明.offsetWidth;
const canvas_矩形说明_H = canvas_矩形说明.offsetHeight;
let rectWidth = 150;
let rectHeight = 100;
const RECT_EDGE_TOLERANCE = 5;
const RECT_MIN_WIDTH = 100;
const RECT_MIN_HEIGHT = 50;

let rectX = (canvas_矩形说明_W - rectWidth) / 2;
let rectY = (canvas_矩形说明_H - rectHeight) / 2;
let rectDragMode = null;
let rectHoverInteraction = null;
const rectDragOffset = { x: 0, y: 0 };
const rectResizeAnchor = { x: 0, y: 0 };

function drawDashedLine(x1, y1, x2, y2) {
  ctx_1.save();
  ctx_1.strokeStyle = "rgba(255,255,255,0.5)";
  ctx_1.setLineDash([8, 6]);
  ctx_1.lineWidth = 2;
  ctx_1.beginPath();
  ctx_1.moveTo(x1, y1);
  ctx_1.lineTo(x2, y2);
  ctx_1.stroke();
  ctx_1.restore();
}

function draw() {
  ctx_1.clearRect(0, 0, canvas_矩形说明_W, canvas_矩形说明_H);
  // 绘制虚线：矩形左上角到上边界
  drawDashedLine(rectX, rectY, rectX, 0);
  // 绘制虚线：矩形左上角到左边界
  drawDashedLine(rectX, rectY, 0, rectY);
  // 绘制矩形
  ctx_1.save();
  ctx_1.fillStyle = "#365";
  ctx_1.fillRect(rectX, rectY, rectWidth, rectHeight);
  ctx_1.restore();

  const activeInteraction = rectDragMode || rectHoverInteraction;
  if (activeInteraction && activeInteraction !== "move") {
    ctx_1.save();
    ctx_1.strokeStyle = "white";
    ctx_1.lineWidth = 1;
    ctx_1.strokeRect(rectX, rectY, rectWidth, rectHeight);
    ctx_1.restore();
  }

  // 在矩形内部靠下方、水平居中绘制"我是矩形"
  ctx_1.save();
  ctx_1.font = "14px 'Noto Sans SC', sans-serif";
  ctx_1.fillStyle = "#ffa";
  ctx_1.textAlign = "center";
  ctx_1.textBaseline = "bottom";
  ctx_1.fillText("我是矩形", rectX + rectWidth / 2, rectY + rectHeight - 5);
  ctx_1.restore();

  // 在矩形内部绘制宽度和高度数字
  ctx_1.save();
  ctx_1.font = "14px 'Google Sans Code', monospace";
  ctx_1.fillStyle = "white";
  ctx_1.textAlign = "center";
  ctx_1.textBaseline = "top";
  // 宽度数字，顶部居中，距离顶部5px
  ctx_1.fillText(Math.round(rectWidth), rectX + rectWidth / 2, rectY + 5);
  // 高度数字，左侧居中，距离左边5px
  ctx_1.textAlign = "left";
  ctx_1.textBaseline = "middle";
  ctx_1.fillText(Math.round(rectHeight), rectX + 5, rectY + rectHeight / 2);
  ctx_1.restore();

  // 更新外部坐标指示器
  if (rectXIndicator) {
    rectXIndicator.style.left = `${rectX + canvas_矩形说明.offsetLeft}px`;
    rectXIndicator.style.top = `${canvas_矩形说明.offsetTop - 10}px`;
    rectXIndicatorNum.textContent = Math.round(rectX);
  }
  if (rectYIndicator) {
    rectYIndicator.style.left = `${canvas_矩形说明.offsetLeft - 10}px`;
    rectYIndicator.style.top = `${rectY + canvas_矩形说明.offsetTop}px`;
    rectYIndicatorNum.textContent = Math.round(rectY);
  }
}

function getRectMousePosition(event) {
  const bounds = canvas_矩形说明.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) * canvas_矩形说明_W) / bounds.width,
    y: ((event.clientY - bounds.top) * canvas_矩形说明_H) / bounds.height,
  };
}

function isPointInRect(x, y) {
  return x >= rectX && x <= rectX + rectWidth && y >= rectY && y <= rectY + rectHeight;
}

function getRectInteraction(x, y) {
  const nearLeft = Math.abs(x - rectX) <= RECT_EDGE_TOLERANCE;
  const nearRight = Math.abs(x - rectX - rectWidth) <= RECT_EDGE_TOLERANCE;
  const nearTop = Math.abs(y - rectY) <= RECT_EDGE_TOLERANCE;
  const nearBottom = Math.abs(y - rectY - rectHeight) <= RECT_EDGE_TOLERANCE;
  if (nearLeft && nearTop) return "nw";
  if (nearRight && nearTop) return "ne";
  if (nearLeft && nearBottom) return "sw";
  if (nearRight && nearBottom) return "se";

  const withinHorizontal = x >= rectX - RECT_EDGE_TOLERANCE && x <= rectX + rectWidth + RECT_EDGE_TOLERANCE;
  const withinVertical = y >= rectY - RECT_EDGE_TOLERANCE && y <= rectY + rectHeight + RECT_EDGE_TOLERANCE;
  if (nearTop && withinHorizontal) return "n";
  if (nearBottom && withinHorizontal) return "s";
  if (nearLeft && withinVertical) return "w";
  if (nearRight && withinVertical) return "e";
  if (isPointInRect(x, y)) return "move";
  return null;
}

function getRectCursor(interaction, dragging = false) {
  if (interaction === "move") return dragging ? "grabbing" : "grab";
  if (interaction === "n" || interaction === "s") return "ns-resize";
  if (interaction === "e" || interaction === "w") return "ew-resize";
  if (interaction === "nw" || interaction === "se") return "nwse-resize";
  if (interaction === "ne" || interaction === "sw") return "nesw-resize";
  return 'url("/Images/Common/鼠标-默认.cur"), auto';
}

function resizeRect(x, y) {
  const edgeX = x - rectDragOffset.x;
  const edgeY = y - rectDragOffset.y;
  if (["w", "nw", "sw"].includes(rectDragMode)) {
    rectX = Math.max(0, Math.min(edgeX, rectResizeAnchor.x - RECT_MIN_WIDTH));
    rectWidth = rectResizeAnchor.x - rectX;
  }
  if (["e", "ne", "se"].includes(rectDragMode)) {
    const right = Math.max(rectResizeAnchor.x + RECT_MIN_WIDTH, Math.min(edgeX, canvas_矩形说明_W));
    rectWidth = right - rectResizeAnchor.x;
  }
  if (["n", "nw", "ne"].includes(rectDragMode)) {
    rectY = Math.max(0, Math.min(edgeY, rectResizeAnchor.y - RECT_MIN_HEIGHT));
    rectHeight = rectResizeAnchor.y - rectY;
  }
  if (["s", "sw", "se"].includes(rectDragMode)) {
    const bottom = Math.max(rectResizeAnchor.y + RECT_MIN_HEIGHT, Math.min(edgeY, canvas_矩形说明_H));
    rectHeight = bottom - rectResizeAnchor.y;
  }
}

canvas_矩形说明.addEventListener("pointerdown", (event) => {
  const { x, y } = getRectMousePosition(event);
  const interaction = getRectInteraction(x, y);
  if (!interaction) return;

  event.preventDefault();
  rectDragMode = interaction;
  if (interaction === "move") {
    rectDragOffset.x = x - rectX;
    rectDragOffset.y = y - rectY;
  } else {
    const centerX = rectX + rectWidth / 2;
    const centerY = rectY + rectHeight / 2;
    const right = rectX + rectWidth;
    const bottom = rectY + rectHeight;
    const anchors = {
      n: { x: centerX, y: bottom },
      e: { x: rectX, y: centerY },
      s: { x: centerX, y: rectY },
      w: { x: right, y: centerY },
      nw: { x: right, y: bottom },
      ne: { x: rectX, y: bottom },
      sw: { x: right, y: rectY },
      se: { x: rectX, y: rectY },
    };
    const interactionPoints = {
      n: { x: centerX, y: rectY },
      e: { x: right, y: centerY },
      s: { x: centerX, y: bottom },
      w: { x: rectX, y: centerY },
      nw: { x: rectX, y: rectY },
      ne: { x: right, y: rectY },
      sw: { x: rectX, y: bottom },
      se: { x: right, y: bottom },
    };
    Object.assign(rectResizeAnchor, anchors[interaction]);
    rectDragOffset.x = x - interactionPoints[interaction].x;
    rectDragOffset.y = y - interactionPoints[interaction].y;
  }
  rectHoverInteraction = interaction;
  canvas_矩形说明.setPointerCapture(event.pointerId);
  canvas_矩形说明.style.cursor = getRectCursor(interaction, true);
  draw();
});

canvas_矩形说明.addEventListener("pointermove", (event) => {
  const { x, y } = getRectMousePosition(event);
  if (!rectDragMode) {
    const interaction = getRectInteraction(x, y);
    canvas_矩形说明.style.cursor = getRectCursor(interaction);
    if (interaction !== rectHoverInteraction) {
      rectHoverInteraction = interaction;
      draw();
    }
    return;
  }

  if (rectDragMode === "move") {
    rectX = Math.max(0, Math.min(x - rectDragOffset.x, canvas_矩形说明_W - rectWidth));
    rectY = Math.max(0, Math.min(y - rectDragOffset.y, canvas_矩形说明_H - rectHeight));
  } else {
    resizeRect(x, y);
  }
  draw();
});

canvas_矩形说明.addEventListener("pointerup", (event) => {
  if (!rectDragMode) return;

  const { x, y } = getRectMousePosition(event);
  rectDragMode = null;
  rectHoverInteraction = getRectInteraction(x, y);
  if (canvas_矩形说明.hasPointerCapture(event.pointerId)) {
    canvas_矩形说明.releasePointerCapture(event.pointerId);
  }
  canvas_矩形说明.style.cursor = getRectCursor(rectHoverInteraction);
  draw();
});

canvas_矩形说明.addEventListener("pointercancel", () => {
  rectDragMode = null;
  rectHoverInteraction = null;
  canvas_矩形说明.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
  draw();
});

canvas_矩形说明.addEventListener("pointerleave", () => {
  if (!rectDragMode) {
    rectHoverInteraction = null;
    canvas_矩形说明.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    draw();
  }
});

draw();

class RectCanvasDemo {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;

    this.config = {
      rect: {
        x: 265,
        y: 100,
        width: 250,
        height: 200,
        minWidth: 20,
        minHeight: 20,
      },
      interaction: {
        edgeTolerance: 5,
        cornerTolerance: 5,
      },
      label: {
        sideOffset: 16,
        bottomOffset: 10,
        font: "14px 'Google Sans Code', 'Consolas', sans-serif",
      },
      code: {
        leftPadding: 16,
        bottomPadding: 16,
        lineHeight: 24,
        font: "14px 'Google Sans Code', 'Consolas', monospace",
      },
      colors: {
        rectFill: "#006400a0",
        rectStroke: "gold",
        anchorFill: "black",
        anchorStroke: "white",
        labelText: "silver",
        normalText: "#e6edf3",
        functionName: "#79c0ff",
        bracket: "#7ee787",
        punctuationGray: "#8b949e",
        operator: "#ff7b72",
        semicolon: "silver",
        number: "#ffd166",
      },
    };

    this.rect = { ...this.config.rect };
    this.hoverRegion = null;
    this.dragRegion = null;
    this.dragStart = { x: 0, y: 0 };
    this.rectStart = { ...this.rect };

    this.initCanvas();
    this.bindEvents();
    this.render();
  }

  initCanvas() {
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(this.dpr, this.dpr);
  }

  bindEvents() {
    this.canvas.addEventListener("mousedown", (event) => this.handleMouseDown(event));
    this.canvas.addEventListener("mousemove", (event) => this.handleMouseMove(event));
    this.canvas.addEventListener("mouseup", () => this.handleMouseUp());
    this.canvas.addEventListener("mouseleave", () => this.handleMouseLeave());
    window.addEventListener("mouseup", () => this.handleMouseUp());
    window.addEventListener("resize", () => {
      this.initCanvas();
      this.render();
    });
  }

  getMousePosition(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * this.canvas.offsetWidth) / rect.width,
      y: ((event.clientY - rect.top) * this.canvas.offsetHeight) / rect.height,
    };
  }

  getHitRegion(x, y) {
    const { edgeTolerance, cornerTolerance } = this.config.interaction;
    const left = this.rect.x;
    const top = this.rect.y;
    const right = this.rect.x + this.rect.width;
    const bottom = this.rect.y + this.rect.height;

    const corners = [
      { key: "nw", x: left, y: top },
      { key: "ne", x: right, y: top },
      { key: "sw", x: left, y: bottom },
      { key: "se", x: right, y: bottom },
    ];

    for (const corner of corners) {
      if (Math.hypot(x - corner.x, y - corner.y) <= cornerTolerance) {
        return corner.key;
      }
    }

    const inHorizontalRange = x >= left - edgeTolerance && x <= right + edgeTolerance;
    const inVerticalRange = y >= top - edgeTolerance && y <= bottom + edgeTolerance;

    if (Math.abs(y - top) <= edgeTolerance && inHorizontalRange) {
      return "n";
    }
    if (Math.abs(y - bottom) <= edgeTolerance && inHorizontalRange) {
      return "s";
    }
    if (Math.abs(x - left) <= edgeTolerance && inVerticalRange) {
      return "w";
    }
    if (Math.abs(x - right) <= edgeTolerance && inVerticalRange) {
      return "e";
    }

    if (x >= left && x <= right && y >= top && y <= bottom) {
      return "move";
    }

    return null;
  }

  getCursorByRegion(region) {
    const cursorMap = {
      nw: "nwse-resize",
      se: "nwse-resize",
      ne: "nesw-resize",
      sw: "nesw-resize",
      n: "ns-resize",
      s: "ns-resize",
      e: "ew-resize",
      w: "ew-resize",
      move: "move",
    };
    return cursorMap[region] || "default";
  }

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  handleMouseDown(event) {
    const { x, y } = this.getMousePosition(event);
    const region = this.getHitRegion(x, y);

    if (!region) {
      return;
    }

    this.dragRegion = region;
    this.hoverRegion = region;
    this.dragStart = { x, y };
    this.rectStart = { ...this.rect };
    this.canvas.style.cursor = this.getCursorByRegion(region);
    this.render();
  }

  handleMouseMove(event) {
    const { x, y } = this.getMousePosition(event);

    if (this.dragRegion) {
      this.applyDrag(x, y);
      this.render();
      return;
    }

    this.hoverRegion = this.getHitRegion(x, y);
    this.canvas.style.cursor = this.getCursorByRegion(this.hoverRegion);
  }

  handleMouseUp() {
    const 拖拽中 = !!this.dragRegion;
    this.dragRegion = null;
    this.canvas.style.cursor = this.getCursorByRegion(this.hoverRegion);
    if (拖拽中) {
      this.render();
    }
  }

  handleMouseLeave() {
    if (!this.dragRegion) {
      this.hoverRegion = null;
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    }
  }

  applyDrag(currentX, currentY) {
    const dx = currentX - this.dragStart.x;
    const dy = currentY - this.dragStart.y;
    const canvasWidth = this.canvas.offsetWidth;
    const canvasHeight = this.canvas.offsetHeight;
    const { minWidth, minHeight } = this.rect;

    if (this.dragRegion === "move") {
      const maxX = canvasWidth - this.rectStart.width;
      const maxY = canvasHeight - this.rectStart.height;
      this.rect.x = this.clamp(this.rectStart.x + dx, 0, maxX);
      this.rect.y = this.clamp(this.rectStart.y + dy, 0, maxY);
      return;
    }

    let left = this.rectStart.x;
    let top = this.rectStart.y;
    let right = this.rectStart.x + this.rectStart.width;
    let bottom = this.rectStart.y + this.rectStart.height;

    if (this.dragRegion.includes("w")) {
      left = this.clamp(this.rectStart.x + dx, 0, right - minWidth);
    }
    if (this.dragRegion.includes("e")) {
      right = this.clamp(this.rectStart.x + this.rectStart.width + dx, left + minWidth, canvasWidth);
    }
    if (this.dragRegion.includes("n")) {
      top = this.clamp(this.rectStart.y + dy, 0, bottom - minHeight);
    }
    if (this.dragRegion.includes("s")) {
      bottom = this.clamp(this.rectStart.y + this.rectStart.height + dy, top + minHeight, canvasHeight);
    }

    this.rect.x = left;
    this.rect.y = top;
    this.rect.width = right - left;
    this.rect.height = bottom - top;
  }

  render() {
    this.ctx.clearRect(0, 0, this.canvas.offsetWidth, this.canvas.offsetHeight);
    this.drawRect();
    this.drawSizeLabels();
    this.drawCodePreview();
  }

  drawRect() {
    const { colors } = this.config;

    this.ctx.fillStyle = colors.rectFill;
    this.ctx.strokeStyle = colors.rectStroke;
    this.ctx.fillRect(this.rect.x, this.rect.y, this.rect.width, this.rect.height);
    this.ctx.strokeRect(this.rect.x, this.rect.y, this.rect.width, this.rect.height);

    if (this.dragRegion) {
      this.ctx.beginPath();
      this.ctx.arc(this.rect.x, this.rect.y, 5, 0, 2 * Math.PI);
      this.ctx.fillStyle = colors.anchorFill;
      this.ctx.strokeStyle = colors.anchorStroke;
      this.ctx.fill();
      this.ctx.stroke();
    }
  }

  drawSizeLabels() {
    const { label, colors } = this.config;
    const widthValue = Math.round(this.rect.width);
    const heightValue = Math.round(this.rect.height);

    this.ctx.font = label.font;
    this.ctx.fillStyle = colors.labelText;

    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "middle";
    this.ctx.fillText(
      `${heightValue}`,
      this.rect.x + this.rect.width + label.sideOffset,
      this.rect.y + this.rect.height / 2,
    );

    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "top";
    this.ctx.fillText(
      `${widthValue}`,
      this.rect.x + this.rect.width / 2,
      this.rect.y + this.rect.height + label.bottomOffset,
    );
  }

  drawCodePreview() {
    const { code, colors } = this.config;
    const lineY = this.canvas.offsetHeight - code.bottomPadding - code.lineHeight / 2;
    const x = Math.round(this.rect.x);
    const y = Math.round(this.rect.y);
    const width = Math.round(this.rect.width);
    const height = Math.round(this.rect.height);

    this.ctx.font = code.font;
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "middle";

    const tokens = [
      { text: "ctx", color: colors.normalText },
      { text: ".", color: colors.punctuationGray },
      { text: "rect", color: colors.functionName },
      { text: "(", color: colors.bracket },
      { text: `${x}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${y}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${width}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${height}`, color: colors.number },
      { text: ")", color: colors.bracket },
      { text: ";", color: colors.semicolon },
    ];

    this.drawTokenLine(code.leftPadding, lineY, tokens);
  }

  drawTokenLine(startX, y, tokens) {
    let currentX = startX;
    tokens.forEach((token) => {
      this.ctx.fillStyle = token.color;
      this.ctx.fillText(token.text, currentX, y);
      currentX += this.ctx.measureText(token.text).width;
    });
  }
}

new RectCanvasDemo("canvas-绘制矩形");

class RoundRectDemo {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;

    this.rectWidth = 300;
    this.rectHeight = 200;
    this.radii = [20, 40, 80, 40];
    this.sliders = [];
    this.hoverSliderIndex = -1;
    this.dragSliderIndex = -1;
    this.canvas.style.touchAction = "none";

    this.initCanvas();
    this.bindEvents();
    this.draw();
  }

  initCanvas() {
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.updateLayout();
  }

  updateLayout() {
    const canvasWidth = this.canvas.offsetWidth;
    const canvasHeight = this.canvas.offsetHeight;
    this.rectWidth = Math.min(300, Math.max(120, canvasWidth - 304));
    this.rectHeight = Math.min(200, Math.max(70, canvasHeight - 206));
    this.rectX = (canvasWidth - this.rectWidth) / 2;
    this.rectY = (canvasHeight - this.rectHeight) / 2;

    const right = this.rectX + this.rectWidth;
    const bottom = this.rectY + this.rectHeight;
    const leftLabelX = this.rectX - 20;
    const rightLabelX = right + 20;
    this.radiusLabelPositions = [
      { x: leftLabelX, y: this.rectY - 15 },
      { x: rightLabelX, y: this.rectY - 15 },
      { x: rightLabelX, y: bottom + 15 },
      { x: leftLabelX, y: bottom + 15 },
    ];

    const sideSpace = Math.min(this.rectX, canvasWidth - right);
    const sliderWidth = Math.max(64, Math.min(150, sideSpace - 72));
    const leftX = leftLabelX - sliderWidth / 2;
    const rightX = rightLabelX - sliderWidth / 2;
    const topY = this.rectY - 54;
    const bottomY = bottom + 27;
    const common = { width: sliderWidth, height: 24, thumbWidth: 8, min: 0, max: 100 };

    this.sliders = [
      { ...common, x: leftX, y: topY, titleOnLeft: true },
      { ...common, x: rightX, y: topY, titleOnLeft: false },
      { ...common, x: rightX, y: bottomY, titleOnLeft: false },
      { ...common, x: leftX, y: bottomY, titleOnLeft: true },
    ];
  }

  bindEvents() {
    this.canvas.addEventListener("pointerdown", (event) => this.handlePointerDown(event));
    this.canvas.addEventListener("pointermove", (event) => this.handlePointerMove(event));
    this.canvas.addEventListener("pointerup", (event) => this.handlePointerUp(event));
    this.canvas.addEventListener("pointercancel", () => this.handlePointerCancel());
    this.canvas.addEventListener("pointerleave", () => this.handlePointerLeave());
    window.addEventListener("resize", () => {
      this.initCanvas();
      this.draw();
    });
  }

  getPointerPosition(event) {
    const bounds = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) * this.canvas.offsetWidth) / bounds.width,
      y: ((event.clientY - bounds.top) * this.canvas.offsetHeight) / bounds.height,
    };
  }

  getSliderIndex(x, y) {
    return this.sliders.findIndex(
      (slider) => x >= slider.x && x <= slider.x + slider.width && y >= slider.y && y <= slider.y + slider.height,
    );
  }

  getThumbCenterX(index) {
    const slider = this.sliders[index];
    const ratio = this.radii[index] / slider.max;
    return slider.x + slider.thumbWidth / 2 + ratio * (slider.width - slider.thumbWidth);
  }

  updateSliderValue(index, x) {
    const slider = this.sliders[index];
    const movableWidth = slider.width - slider.thumbWidth;
    const relativeX = Math.max(0, Math.min(movableWidth, x - slider.x - slider.thumbWidth / 2));
    this.radii[index] = Math.round((relativeX / movableWidth) * slider.max);
  }

  handlePointerDown(event) {
    const { x, y } = this.getPointerPosition(event);
    const sliderIndex = this.getSliderIndex(x, y);
    if (sliderIndex === -1) {
      return;
    }

    event.preventDefault();
    this.canvas.setPointerCapture(event.pointerId);
    this.hoverSliderIndex = sliderIndex;
    this.dragSliderIndex = sliderIndex;
    this.canvas.style.cursor = "ew-resize";
    this.updateSliderValue(sliderIndex, x);
    this.draw();
  }

  handlePointerMove(event) {
    const { x, y } = this.getPointerPosition(event);
    if (this.dragSliderIndex !== -1) {
      this.updateSliderValue(this.dragSliderIndex, x);
      this.draw();
      return;
    }

    this.hoverSliderIndex = this.getSliderIndex(x, y);
    this.canvas.style.cursor =
      this.hoverSliderIndex === -1 ? 'url("/Images/Common/鼠标-默认.cur"), auto' : "ew-resize";
    this.draw();
  }

  handlePointerUp(event) {
    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }
    const { x, y } = this.getPointerPosition(event);
    this.dragSliderIndex = -1;
    this.hoverSliderIndex = this.getSliderIndex(x, y);
    this.canvas.style.cursor = this.hoverSliderIndex === -1 ? "default" : "ew-resize";
    this.draw();
  }

  handlePointerCancel() {
    this.dragSliderIndex = -1;
    this.hoverSliderIndex = -1;
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    this.draw();
  }

  handlePointerLeave() {
    if (this.dragSliderIndex === -1) {
      this.hoverSliderIndex = -1;
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
      this.draw();
    }
  }

  draw() {
    this.updateLayout();
    this.ctx.clearRect(0, 0, this.canvas.offsetWidth, this.canvas.offsetHeight);
    this.drawRect();
    this.drawRadiusLabels();
    this.drawSliders();
    this.drawCodePreview();
  }

  drawRect() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.roundRect(this.rectX, this.rectY, this.rectWidth, this.rectHeight, this.radii);
    this.ctx.fillStyle = "darkgreen";
    this.ctx.strokeStyle = "gold";
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.restore();
  }

  drawRadiusLabels() {
    this.ctx.save();
    this.ctx.font = "16px 'Google Sans Code', monospace";
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";
    this.radii.forEach((radius, index) => {
      const position = this.radiusLabelPositions[index];
      this.ctx.fillStyle = index === this.hoverSliderIndex || index === this.dragSliderIndex ? "#ffd166" : "#ccc";
      this.ctx.fillText(`${radius}`, position.x, position.y);
    });
    this.ctx.restore();
  }

  drawSliders() {
    this.ctx.save();
    this.ctx.font = "12px 'Google Sans Code', Consolas, MiSans, 'Noto Sans SC', 微软雅黑, sans-serif";
    this.ctx.textBaseline = "middle";

    this.sliders.forEach((slider, index) => {
      const active = index === this.hoverSliderIndex || index === this.dragSliderIndex;
      const thumbCenterX = this.getThumbCenterX(index);
      const titleX = slider.titleOnLeft ? slider.x - 8 : slider.x + slider.width + 8;
      this.ctx.textAlign = slider.titleOnLeft ? "right" : "left";
      this.ctx.fillStyle = active ? "#f0f6fc" : "#abb4be";
      this.ctx.fillText("圆角半径", titleX, slider.y + slider.height / 2);

      this.ctx.beginPath();
      this.ctx.roundRect(slider.x, slider.y, slider.width, slider.height, slider.height / 2);
      this.ctx.fillStyle = "#30363d";
      this.ctx.fill();

      const progressWidth = (this.radii[index] / slider.max) * slider.width;
      if (progressWidth > 0) {
        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(slider.x, slider.y, progressWidth, slider.height);
        this.ctx.clip();
        this.ctx.globalAlpha = 0.65;
        this.ctx.fillStyle = "#59a0df";
        this.ctx.beginPath();
        this.ctx.roundRect(slider.x, slider.y, slider.width, slider.height, slider.height / 2);
        this.ctx.fill();
        this.ctx.restore();
      }

      this.ctx.beginPath();
      this.ctx.roundRect(
        thumbCenterX - slider.thumbWidth / 2,
        slider.y,
        slider.thumbWidth,
        slider.height,
        2,
      );
      this.ctx.fillStyle = active ? "#ffffff" : "#c9d1d9";
      this.ctx.fill();
    });
    this.ctx.restore();
  }

  getSimplifiedRadii() {
    const [topLeft, topRight, bottomRight, bottomLeft] = this.radii;
    if (topLeft === topRight && topRight === bottomRight && bottomRight === bottomLeft) {
      return [topLeft];
    }
    if (topLeft === bottomRight && topRight === bottomLeft) {
      return [topLeft, topRight];
    }
    if (topRight === bottomLeft) {
      return [topLeft, topRight, bottomRight];
    }
    return this.radii;
  }

  drawCodePreview() {
    const colors = {
      normalText: "#e6edf3",
      functionName: "#79c0ff",
      bracket: "#7ee787",
      punctuationGray: "#8b949e",
      semicolon: "silver",
      number: "#ffd166",
    };
    const x = Math.round(this.rectX);
    const y = Math.round(this.rectY);
    const tokens = [
      { text: "ctx", color: colors.normalText },
      { text: ".", color: colors.punctuationGray },
      { text: "roundRect", color: colors.functionName },
      { text: "(", color: colors.bracket },
      { text: `${x}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${y}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${this.rectWidth}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${this.rectHeight}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: " [", color: colors.bracket },
    ];
    this.getSimplifiedRadii().forEach((radius, index) => {
      if (index > 0) {
        tokens.push({ text: ", ", color: colors.punctuationGray });
      }
      tokens.push({ text: `${radius}`, color: colors.number });
    });
    tokens.push(
      { text: "]", color: colors.bracket },
      { text: ")", color: colors.bracket },
      { text: ";", color: colors.semicolon },
    );

    this.ctx.save();
    this.ctx.font = "14px 'Google Sans Code', 'Consolas', monospace";
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "middle";
    let currentX = 16;
    const lineY = this.canvas.offsetHeight - 16 - 24 / 2;
    tokens.forEach((token) => {
      this.ctx.fillStyle = token.color;
      this.ctx.fillText(token.text, currentX, lineY);
      currentX += this.ctx.measureText(token.text).width;
    });
    this.ctx.restore();
  }
}

new RoundRectDemo("canvas-round-rect");

class CircleDemo {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;

    this.config = {
      circle: {
        centerX: 390,
        centerY: 200,
        radius: 100,
        minRadius: 20,
      },
      slider: {
        x: 20,
        width: 200,
        height: 6,
        thumbRadius: 10,
        startY: 40,
        gap: 55,
        minValue: 0,
        maxValue: 2 * Math.PI,
      },
      interaction: {
        centerHitRadius: 12,
        circumferenceTolerance: 10,
      },
      code: {
        leftPadding: 16,
        bottomPadding: 16,
        lineHeight: 24,
        font: "14px 'Google Sans Code', 'Consolas', monospace",
      },
      label: {
        font: "16px 'Google Sans Code', 'Consolas', sans-serif",
        offsetY: 25,
      },
      colors: {
        circleFill: "darkgreen",
        circleStroke: "gold",
        centerFill: "black",
        centerStroke: "white",
        coordText: "white",
        coordColon: "#8b949e",
        coordNumber: "#ffd166",
        coordComma: "#79c0ff",
        sliderTrack: "#333",
        sliderProgress: "#4CAF50",
        sliderTrackBorder: "#666",
        sliderThumb: "#4CAF50",
        sliderThumbActive: "#2C8F30",
        sliderLabel: "#aaa",
        sliderNumber: "#FFD700",
        normalText: "#e6edf3",
        functionName: "#79c0ff",
        bracket: "#7ee787",
        punctuationGray: "#8b949e",
        operator: "lightseagreen",
        semicolon: "silver",
        number: "#ffd166",
        decimalPoint: "#b0924e",
      },
    };

    this.circle = { ...this.config.circle };
    this.startAngle = 0;
    this.endAngle = 2 * Math.PI;
    this.sliders = {
      start: {
        key: "start",
        label: "起始弧度: ",
        x: this.config.slider.x,
        y: this.config.slider.startY,
        width: this.config.slider.width,
        height: this.config.slider.height,
        thumbRadius: this.config.slider.thumbRadius,
        isDragging: false,
        isHovered: false,
      },
      end: {
        key: "end",
        label: "结束弧度: ",
        x: this.config.slider.x,
        y: this.config.slider.startY + this.config.slider.gap,
        width: this.config.slider.width,
        height: this.config.slider.height,
        thumbRadius: this.config.slider.thumbRadius,
        isDragging: false,
        isHovered: false,
      },
    };
    this.dragMode = null;
    this.dragOffset = { x: 0, y: 0 };

    this.initCanvas();
    this.bindEvents();
    this.render();
  }

  initCanvas() {
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(this.dpr, this.dpr);
  }

  bindEvents() {
    this.canvas.addEventListener("mousedown", (e) => this.handleMouseDown(e));
    this.canvas.addEventListener("mousemove", (e) => this.handleMouseMove(e));
    this.canvas.addEventListener("mouseup", () => this.handleMouseUp());
    this.canvas.addEventListener("mouseleave", () => this.handleMouseLeave());
    window.addEventListener("mouseup", () => this.handleMouseUp());
    window.addEventListener("resize", () => {
      this.initCanvas();
      this.render();
    });
  }

  getMousePosition(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * this.canvas.offsetWidth) / rect.width,
      y: ((e.clientY - rect.top) * this.canvas.offsetHeight) / rect.height,
    };
  }

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  getHitMode(x, y) {
    const { centerHitRadius, circumferenceTolerance } = this.config.interaction;
    const dx = x - this.circle.centerX;
    const dy = y - this.circle.centerY;
    const distance = Math.hypot(dx, dy);

    if (Math.abs(distance - this.circle.radius) <= circumferenceTolerance) {
      return "radius";
    }

    if (distance <= centerHitRadius) {
      return "center";
    }

    return null;
  }

  getRadiusCursorByAngle(x, y) {
    const dx = x - this.circle.centerX;
    const dy = y - this.circle.centerY;
    if (dx === 0 && dy === 0) {
      return "ew-resize";
    }

    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const normalized = (angle + 360) % 360;

    if (normalized < 22.5 || normalized >= 337.5 || (normalized >= 157.5 && normalized < 202.5)) {
      return "ew-resize";
    }

    if ((normalized >= 67.5 && normalized < 112.5) || (normalized >= 247.5 && normalized < 292.5)) {
      return "ns-resize";
    }

    if ((normalized >= 22.5 && normalized < 67.5) || (normalized >= 202.5 && normalized < 247.5)) {
      return "nwse-resize";
    }

    return "nesw-resize";
  }

  getSliderValue(sliderKey) {
    return sliderKey === "start" ? this.startAngle : this.endAngle;
  }

  setSliderValue(sliderKey, value) {
    if (sliderKey === "start") {
      this.startAngle = value;
      return;
    }
    this.endAngle = value;
  }

  getSliderThumbX(slider) {
    const value = this.getSliderValue(slider.key);
    const ratio = (value - this.config.slider.minValue) / (this.config.slider.maxValue - this.config.slider.minValue);
    return slider.x + ratio * slider.width;
  }

  getSliderAtPosition(x, y) {
    const sliders = Object.values(this.sliders);
    for (const slider of sliders) {
      const thumbX = this.getSliderThumbX(slider);
      const thumbY = slider.y + slider.height / 2;
      const distance = Math.hypot(x - thumbX, y - thumbY);
      if (distance <= slider.thumbRadius) {
        return slider;
      }
    }
    return null;
  }

  updateSliderHover(x, y) {
    let hasChange = false;
    const hitSlider = this.getSliderAtPosition(x, y);

    Object.values(this.sliders).forEach((slider) => {
      const nextHovered = !!hitSlider && hitSlider.key === slider.key;
      if (slider.isHovered !== nextHovered) {
        slider.isHovered = nextHovered;
        hasChange = true;
      }
    });

    return { hasChange, hitSlider };
  }

  updateSliderValueByMouse(slider, mouseX) {
    const relativeX = this.clamp(mouseX - slider.x, 0, slider.width);
    const value =
      (relativeX / slider.width) * (this.config.slider.maxValue - this.config.slider.minValue) +
      this.config.slider.minValue;
    this.setSliderValue(slider.key, value);
  }

  handleMouseDown(e) {
    const { x, y } = this.getMousePosition(e);
    const sliderHit = this.getSliderAtPosition(x, y);

    if (sliderHit) {
      sliderHit.isDragging = true;
      this.dragMode = `slider-${sliderHit.key}`;
      this.canvas.style.cursor = "ew-resize";
      return;
    }

    const hitMode = this.getHitMode(x, y);

    if (!hitMode) {
      return;
    }

    this.dragMode = hitMode;
    if (hitMode === "center") {
      this.dragOffset.x = x - this.circle.centerX;
      this.dragOffset.y = y - this.circle.centerY;
      this.canvas.style.cursor = "move";
    } else {
      this.canvas.style.cursor = this.getRadiusCursorByAngle(x, y);
    }
  }

  handleMouseMove(e) {
    const { x, y } = this.getMousePosition(e);

    if (this.dragMode === "slider-start") {
      this.updateSliderValueByMouse(this.sliders.start, x);
      this.render();
      return;
    }

    if (this.dragMode === "slider-end") {
      this.updateSliderValueByMouse(this.sliders.end, x);
      this.render();
      return;
    }

    if (this.dragMode === "center") {
      const maxX = this.canvas.offsetWidth - this.circle.radius;
      const maxY = this.canvas.offsetHeight - this.circle.radius;
      const minX = this.circle.radius;
      const minY = this.circle.radius;

      this.circle.centerX = this.clamp(x - this.dragOffset.x, minX, maxX);
      this.circle.centerY = this.clamp(y - this.dragOffset.y, minY, maxY);
      this.render();
      return;
    }

    if (this.dragMode === "radius") {
      const newRadius = Math.hypot(x - this.circle.centerX, y - this.circle.centerY);
      const maxRadiusByCanvas = Math.min(
        this.circle.centerX,
        this.circle.centerY,
        this.canvas.offsetWidth - this.circle.centerX,
        this.canvas.offsetHeight - this.circle.centerY,
      );
      this.circle.radius = this.clamp(newRadius, this.config.circle.minRadius, maxRadiusByCanvas);
      this.canvas.style.cursor = this.getRadiusCursorByAngle(x, y);
      this.render();
      return;
    }

    const { hasChange, hitSlider } = this.updateSliderHover(x, y);
    if (hitSlider) {
      this.canvas.style.cursor = "ew-resize";
      if (hasChange) {
        this.render();
      }
      return;
    }

    const hoverMode = this.getHitMode(x, y);
    if (hoverMode === "center") {
      this.canvas.style.cursor = "move";
    } else if (hoverMode === "radius") {
      this.canvas.style.cursor = this.getRadiusCursorByAngle(x, y);
    } else {
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    }

    if (hasChange) {
      this.render();
    }
  }

  handleMouseUp() {
    Object.values(this.sliders).forEach((slider) => {
      slider.isDragging = false;
    });
    this.dragMode = null;
  }

  handleMouseLeave() {
    let hasChange = false;
    Object.values(this.sliders).forEach((slider) => {
      slider.isDragging = false;
      if (slider.isHovered) {
        slider.isHovered = false;
        hasChange = true;
      }
    });
    this.dragMode = null;
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    if (hasChange) {
      this.render();
    }
  }

  formatAngle(angle) {
    const pi = Math.PI;
    if (Math.abs(angle - 0) < 0.01) return "0";
    if (Math.abs(angle - pi / 2) < 0.01) return "0.5π";
    if (Math.abs(angle - pi) < 0.01) return "π";
    if (Math.abs(angle - 1.5 * pi) < 0.01) return "1.5π";
    if (Math.abs(angle - 2 * pi) < 0.01) return "2π";
    return parseFloat(angle.toFixed(2)).toString();
  }

  getAngleCodeTokens(angle, withLeadingSpace = false) {
    const { colors } = this.config;
    const prefix = withLeadingSpace ? " " : "";
    const pi = Math.PI;

    if (Math.abs(angle - 2 * pi) < 0.01) {
      return [
        { text: `${prefix}2`, color: colors.number },
        { text: "*", color: colors.operator, gapBefore: 6, gapAfter: 6 },
        { text: "Math", color: colors.number },
        { text: ".", color: colors.punctuationGray },
        { text: "PI", color: colors.number },
      ];
    }

    if (Math.abs(angle - pi) < 0.01) {
      return [
        { text: `${prefix}Math`, color: colors.number },
        { text: ".", color: colors.punctuationGray },
        { text: "PI", color: colors.number },
      ];
    }

    const angleText = parseFloat(angle.toFixed(2)).toString();
    if (!angleText.includes(".")) {
      return [{ text: `${prefix}${angleText}`, color: colors.number }];
    }

    const [intPart, decimalPart] = angleText.split(".");
    return [
      { text: `${prefix}${intPart}`, color: colors.number },
      { text: ".", color: colors.decimalPoint },
      { text: decimalPart, color: colors.number },
    ];
  }

  render() {
    this.ctx.clearRect(0, 0, this.canvas.offsetWidth, this.canvas.offsetHeight);
    this.drawSlider(this.sliders.start);
    this.drawSlider(this.sliders.end);
    this.drawCircle();
    this.drawArcCodePreview();
  }

  drawSlider(slider) {
    const { colors } = this.config;

    this.ctx.save();
    this.ctx.fillStyle = colors.sliderTrack;
    this.ctx.fillRect(slider.x, slider.y, slider.width, slider.height);

    const thumbX = this.getSliderThumbX(slider);
    this.ctx.fillStyle = colors.sliderProgress;
    this.ctx.fillRect(slider.x, slider.y, thumbX - slider.x, slider.height);

    this.ctx.strokeStyle = colors.sliderTrackBorder;
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(slider.x, slider.y, slider.width, slider.height);

    const thumbY = slider.y + slider.height / 2;
    this.ctx.beginPath();
    this.ctx.arc(thumbX, thumbY, slider.thumbRadius, 0, 2 * Math.PI);
    this.ctx.fillStyle = slider.isHovered || slider.isDragging ? colors.sliderThumbActive : colors.sliderThumb;
    this.ctx.fill();

    this.ctx.font = "14px 'Google Sans Code', sans-serif";
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "bottom";

    this.ctx.fillStyle = colors.sliderLabel;
    this.ctx.fillText(slider.label, slider.x, slider.y - 10);

    const labelWidth = this.ctx.measureText(slider.label).width;
    this.ctx.fillStyle = colors.sliderNumber;
    this.ctx.fillText(this.formatAngle(this.getSliderValue(slider.key)), slider.x + labelWidth, slider.y - 10);
    this.ctx.restore();
  }

  drawCircle() {
    const { colors } = this.config;

    this.ctx.beginPath();
    this.ctx.arc(this.circle.centerX, this.circle.centerY, this.circle.radius, this.startAngle, this.endAngle);
    this.ctx.fillStyle = colors.circleFill;
    this.ctx.strokeStyle = colors.circleStroke;
    this.ctx.fill();
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.arc(this.circle.centerX, this.circle.centerY, 5, 0, 2 * Math.PI);
    this.ctx.fillStyle = colors.centerFill;
    this.ctx.strokeStyle = colors.centerStroke;
    this.ctx.fill();
    this.ctx.stroke();

    this.ctx.font = this.config.label.font;
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "middle";
    const tokens = [
      { text: "圆心坐标", color: colors.coordText },
      { text: "：", color: colors.coordColon },
      { text: `${Math.round(this.circle.centerX)}`, color: colors.coordNumber },
      { text: ",", color: colors.coordComma },
      { text: ` ${Math.round(this.circle.centerY)}`, color: colors.coordNumber, gapBefore: -2 },
    ];
    const textWidth = tokens.reduce(
      (width, token) => width + (token.gapBefore || 0) + this.ctx.measureText(token.text).width,
      0,
    );
    const labelY = this.circle.centerY - this.circle.radius - this.config.label.offsetY;
    this.drawTokenLine(this.circle.centerX - textWidth / 2, labelY, tokens);
  }

  drawArcCodePreview() {
    const { code, colors } = this.config;
    const x = Math.round(this.circle.centerX);
    const y = Math.round(this.circle.centerY);
    const radius = Math.round(this.circle.radius);
    const lineY = this.canvas.offsetHeight - code.bottomPadding - code.lineHeight / 2;

    this.ctx.font = code.font;
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "middle";

    const tokens = [
      { text: "ctx", color: colors.normalText },
      { text: ".", color: colors.punctuationGray },
      { text: "arc", color: colors.functionName },
      { text: "(", color: colors.bracket },
      { text: `${x}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${y}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${radius}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      ...this.getAngleCodeTokens(this.startAngle, true),
      { text: ",", color: colors.punctuationGray },
      ...this.getAngleCodeTokens(this.endAngle, true),
      { text: ")", color: colors.bracket },
      { text: ";", color: colors.semicolon },
    ];

    this.drawTokenLine(code.leftPadding, lineY, tokens);
  }

  drawTokenLine(startX, y, tokens) {
    let currentX = startX;
    tokens.forEach((token) => {
      if (token.gapBefore) {
        currentX += token.gapBefore;
      }
      this.ctx.fillStyle = token.color;
      this.ctx.fillText(token.text, currentX, y);
      currentX += this.ctx.measureText(token.text).width;
      if (token.gapAfter) {
        currentX += token.gapAfter;
      }
    });
  }
}

// 创建实例
new CircleDemo("canvas-circle");

class EllipseCanvas {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;

    this.config = {
      ellipse: {
        centerX: 375,
        centerY: 200,
        radiusX: 150,
        radiusY: 75,
        minRadius: 20,
      },
      interaction: {
        circumferenceTolerance: 10,
        axisAngleTolerance: Math.PI / 8,
      },
      code: {
        leftPadding: 16,
        bottomPadding: 16,
        lineHeight: 24,
        font: "14px 'Google Sans Code', 'Consolas', monospace",
      },
      label: {
        font: "16px 'Google Sans Code', 'Consolas', sans-serif",
        offsetY: 25,
      },
      colors: {
        ellipseFill: "darkgreen",
        ellipseStroke: "gold",
        centerFill: "black",
        centerStroke: "white",
        coordText: "white",
        coordColon: "#8b949e",
        coordNumber: "#ffd166",
        coordComma: "#79c0ff",
        normalText: "#e6edf3",
        functionName: "#79c0ff",
        bracket: "#7ee787",
        punctuationGray: "#8b949e",
        operator: "lightseagreen",
        semicolon: "silver",
        number: "#ffd166",
        decimalPoint: "#b0924e",
      },
    };

    this.ellipse = { ...this.config.ellipse };
    this.rotationAngle = 0;
    this.dragMode = null;
    this.dragOffset = { x: 0, y: 0 };
    this.slider = {
      x: 0,
      y: 40,
      width: 150,
      height: 8,
      thumbRadius: 10,
      isDragging: false,
      minValue: 0,
      maxValue: 2 * Math.PI,
      value: 0,
    };

    this.init();
    this.setupEventListeners();
    this.draw();
  }

  init() {
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(this.dpr, this.dpr);
    this.slider.x = this.canvas.offsetWidth - this.slider.width - 20;
  }

  setupEventListeners() {
    this.canvas.addEventListener("mousedown", (e) => this.handleMouseDown(e));
    this.canvas.addEventListener("mousemove", (e) => this.handleMouseMove(e));
    this.canvas.addEventListener("mouseup", () => this.handleMouseUp());
    this.canvas.addEventListener("mouseleave", () => this.handleMouseLeave());
    window.addEventListener("mouseup", () => this.handleMouseUp());
    window.addEventListener("resize", () => {
      this.init();
      this.keepEllipseInsideCanvas();
      this.draw();
    });
  }

  getMousePosition(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * this.canvas.offsetWidth) / rect.width,
      y: ((e.clientY - rect.top) * this.canvas.offsetHeight) / rect.height,
    };
  }

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  getLocalPosition(x, y) {
    const dx = x - this.ellipse.centerX;
    const dy = y - this.ellipse.centerY;
    const cos = Math.cos(this.rotationAngle);
    const sin = Math.sin(this.rotationAngle);
    return {
      x: dx * cos + dy * sin,
      y: -dx * sin + dy * cos,
    };
  }

  getEllipseExtents() {
    const { radiusX, radiusY } = this.ellipse;
    const cos = Math.cos(this.rotationAngle);
    const sin = Math.sin(this.rotationAngle);
    return {
      x: Math.hypot(radiusX * cos, radiusY * sin),
      y: Math.hypot(radiusX * sin, radiusY * cos),
    };
  }

  keepEllipseInsideCanvas() {
    const extents = this.getEllipseExtents();
    const width = this.canvas.offsetWidth;
    const height = this.canvas.offsetHeight;
    this.ellipse.centerX =
      width >= extents.x * 2 ? this.clamp(this.ellipse.centerX, extents.x, width - extents.x) : width / 2;
    this.ellipse.centerY =
      height >= extents.y * 2 ? this.clamp(this.ellipse.centerY, extents.y, height - extents.y) : height / 2;
  }

  getSliderThumbX() {
    return this.slider.x + (this.slider.value / this.slider.maxValue) * this.slider.width;
  }

  getSliderAtPosition(x, y) {
    const distance = Math.hypot(x - this.getSliderThumbX(), y - (this.slider.y + this.slider.height / 2));
    return distance <= this.slider.thumbRadius;
  }

  getHitMode(x, y) {
    const { radiusX, radiusY } = this.ellipse;
    const local = this.getLocalPosition(x, y);
    const normalizedDistance = Math.hypot(local.x / radiusX, local.y / radiusY);
    const circumferenceTolerance = this.config.interaction.circumferenceTolerance / Math.min(radiusX, radiusY);

    if (Math.abs(normalizedDistance - 1) <= circumferenceTolerance) {
      const angle = Math.abs(Math.atan2(local.y, local.x));
      const horizontalAngle = Math.min(angle, Math.PI - angle);
      const verticalAngle = Math.abs(Math.PI / 2 - angle);
      const tolerance = this.config.interaction.axisAngleTolerance;

      if (horizontalAngle <= tolerance) {
        return "radiusX";
      }
      if (verticalAngle <= tolerance) {
        return "radiusY";
      }
    }

    return normalizedDistance <= 1 ? "move" : null;
  }

  getResizeCursor(mode) {
    const angle = this.rotationAngle + (mode === "radiusY" ? Math.PI / 2 : 0);
    const normalized = ((angle % Math.PI) + Math.PI) % Math.PI;
    if (normalized < Math.PI / 8 || normalized >= (7 * Math.PI) / 8) {
      return "ew-resize";
    }
    if (normalized < (3 * Math.PI) / 8) {
      return "nwse-resize";
    }
    if (normalized < (5 * Math.PI) / 8) {
      return "ns-resize";
    }
    return "nesw-resize";
  }

  getMaxRadius(mode) {
    const { centerX, centerY, radiusX, radiusY } = this.ellipse;
    const horizontalLimit = Math.min(centerX, this.canvas.offsetWidth - centerX);
    const verticalLimit = Math.min(centerY, this.canvas.offsetHeight - centerY);
    const cos = Math.abs(Math.cos(this.rotationAngle));
    const sin = Math.abs(Math.sin(this.rotationAngle));
    let maxRadius = Infinity;

    if (mode === "radiusX") {
      if (cos > 0.0001) {
        const remaining = horizontalLimit ** 2 - (radiusY * sin) ** 2;
        maxRadius = Math.min(maxRadius, Math.sqrt(Math.max(0, remaining)) / cos);
      }
      if (sin > 0.0001) {
        const remaining = verticalLimit ** 2 - (radiusY * cos) ** 2;
        maxRadius = Math.min(maxRadius, Math.sqrt(Math.max(0, remaining)) / sin);
      }
    } else {
      if (sin > 0.0001) {
        const remaining = horizontalLimit ** 2 - (radiusX * cos) ** 2;
        maxRadius = Math.min(maxRadius, Math.sqrt(Math.max(0, remaining)) / sin);
      }
      if (cos > 0.0001) {
        const remaining = verticalLimit ** 2 - (radiusX * sin) ** 2;
        maxRadius = Math.min(maxRadius, Math.sqrt(Math.max(0, remaining)) / cos);
      }
    }

    return maxRadius;
  }

  handleMouseDown(e) {
    const { x, y } = this.getMousePosition(e);

    if (this.getSliderAtPosition(x, y)) {
      this.slider.isDragging = true;
      this.dragMode = "slider";
      this.canvas.style.cursor = "ew-resize";
      return;
    }

    const hitMode = this.getHitMode(x, y);
    if (!hitMode) {
      return;
    }

    this.dragMode = hitMode;
    if (hitMode === "move") {
      this.dragOffset.x = x - this.ellipse.centerX;
      this.dragOffset.y = y - this.ellipse.centerY;
      this.canvas.style.cursor = "move";
    } else {
      const local = this.getLocalPosition(x, y);
      const value = hitMode === "radiusX" ? local.x : local.y;
      this.resizeOffset = this.ellipse[hitMode] - Math.abs(value);
      this.canvas.style.cursor = this.getResizeCursor(hitMode);
    }
  }

  handleMouseMove(e) {
    const { x, y } = this.getMousePosition(e);

    if (this.dragMode === "slider") {
      const relativeX = this.clamp(x - this.slider.x, 0, this.slider.width);
      this.slider.value = (relativeX / this.slider.width) * this.slider.maxValue;
      this.rotationAngle = this.slider.value;
      this.keepEllipseInsideCanvas();
      this.draw();
      return;
    }

    if (this.dragMode === "move") {
      const extents = this.getEllipseExtents();
      this.ellipse.centerX = this.clamp(
        x - this.dragOffset.x,
        extents.x,
        this.canvas.offsetWidth - extents.x,
      );
      this.ellipse.centerY = this.clamp(
        y - this.dragOffset.y,
        extents.y,
        this.canvas.offsetHeight - extents.y,
      );
      this.draw();
      return;
    }

    if (this.dragMode === "radiusX" || this.dragMode === "radiusY") {
      const local = this.getLocalPosition(x, y);
      const value = this.dragMode === "radiusX" ? local.x : local.y;
      const maxRadius = this.getMaxRadius(this.dragMode);
      this.ellipse[this.dragMode] = this.clamp(
        Math.abs(value) + this.resizeOffset,
        this.ellipse.minRadius,
        maxRadius,
      );
      this.canvas.style.cursor = this.getResizeCursor(this.dragMode);
      this.draw();
      return;
    }

    if (this.getSliderAtPosition(x, y)) {
      this.canvas.style.cursor = "ew-resize";
      return;
    }

    const hoverMode = this.getHitMode(x, y);
    if (hoverMode === "move") {
      this.canvas.style.cursor = "move";
    } else if (hoverMode === "radiusX" || hoverMode === "radiusY") {
      this.canvas.style.cursor = this.getResizeCursor(hoverMode);
    } else {
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    }
  }

  handleMouseUp() {
    this.slider.isDragging = false;
    this.dragMode = null;
  }

  handleMouseLeave() {
    this.handleMouseUp();
    this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
  }

  formatAngle(angle) {
    const pi = Math.PI;
    if (Math.abs(angle) < 0.01) return "0";
    if (Math.abs(angle - pi / 2) < 0.01) return "0.5π";
    if (Math.abs(angle - pi) < 0.01) return "π";
    if (Math.abs(angle - 1.5 * pi) < 0.01) return "1.5π";
    if (Math.abs(angle - 2 * pi) < 0.01) return "2π";
    return parseFloat(angle.toFixed(2)).toString();
  }

  getAngleCodeTokens(angle, withLeadingSpace = false) {
    const { colors } = this.config;
    const prefix = withLeadingSpace ? " " : "";
    const pi = Math.PI;

    if (Math.abs(angle - 2 * pi) < 0.01) {
      return [
        { text: `${prefix}2`, color: colors.number },
        { text: "*", color: colors.operator, gapBefore: 6, gapAfter: 6 },
        { text: "Math", color: colors.number },
        { text: ".", color: colors.punctuationGray },
        { text: "PI", color: colors.number },
      ];
    }

    if (Math.abs(angle - pi) < 0.01) {
      return [
        { text: `${prefix}Math`, color: colors.number },
        { text: ".", color: colors.punctuationGray },
        { text: "PI", color: colors.number },
      ];
    }

    const angleText = parseFloat(angle.toFixed(2)).toString();
    if (!angleText.includes(".")) {
      return [{ text: `${prefix}${angleText}`, color: colors.number }];
    }

    const [intPart, decimalPart] = angleText.split(".");
    return [
      { text: `${prefix}${intPart}`, color: colors.number },
      { text: ".", color: colors.decimalPoint },
      { text: decimalPart, color: colors.number },
    ];
  }

  drawSlider() {
    this.ctx.save();
    this.ctx.fillStyle = "#444";
    this.ctx.fillRect(this.slider.x, this.slider.y, this.slider.width, this.slider.height);

    const progressWidth = (this.slider.value / this.slider.maxValue) * this.slider.width;
    this.ctx.fillStyle = "#669919";
    this.ctx.fillRect(this.slider.x, this.slider.y, progressWidth, this.slider.height);

    const thumbX = this.getSliderThumbX();
    const thumbY = this.slider.y + this.slider.height / 2;
    this.ctx.beginPath();
    this.ctx.arc(thumbX, thumbY, this.slider.thumbRadius, 0, 2 * Math.PI);
    this.ctx.fill();

    this.ctx.fillStyle = "lightskyblue";
    this.ctx.font = "14px 'Google Sans Code', sans-serif";
    this.ctx.textAlign = "center";
    this.ctx.fillText(this.formatAngle(this.slider.value), thumbX, this.slider.y - 12);

    this.ctx.fillStyle = "#aaa";
    this.ctx.textAlign = "left";
    this.ctx.fillText("旋转弧度", this.slider.x, this.slider.y + this.slider.height + 25);
    this.ctx.restore();
  }

  drawEllipse() {
    const { colors } = this.config;
    const { centerX, centerY, radiusX, radiusY } = this.ellipse;

    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.ellipse(centerX, centerY, radiusX, radiusY, this.rotationAngle, 0, 2 * Math.PI);
    this.ctx.fillStyle = colors.ellipseFill;
    this.ctx.strokeStyle = colors.ellipseStroke;
    this.ctx.lineWidth = 2;
    this.ctx.fill();
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, 5, 0, 2 * Math.PI);
    this.ctx.fillStyle = colors.centerFill;
    this.ctx.strokeStyle = colors.centerStroke;
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.restore();
  }

  drawCenterLabel() {
    const { colors } = this.config;
    const extents = this.getEllipseExtents();
    const tokens = [
      { text: "圆心坐标", color: colors.coordText },
      { text: "：", color: colors.coordColon },
      { text: `${Math.round(this.ellipse.centerX)}`, color: colors.coordNumber },
      { text: ",", color: colors.coordComma },
      { text: ` ${Math.round(this.ellipse.centerY)}`, color: colors.coordNumber, gapBefore: -2 },
    ];

    this.ctx.save();
    this.ctx.font = this.config.label.font;
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "middle";
    const textWidth = tokens.reduce(
      (width, token) => width + (token.gapBefore || 0) + this.ctx.measureText(token.text).width,
      0,
    );
    const labelY = Math.max(16, this.ellipse.centerY - extents.y - this.config.label.offsetY);
    this.drawTokenLine(this.ellipse.centerX - textWidth / 2, labelY, tokens);
    this.ctx.restore();
  }

  drawCodePreview() {
    const { code, colors } = this.config;
    const x = Math.round(this.ellipse.centerX);
    const y = Math.round(this.ellipse.centerY);
    const radiusX = Math.round(this.ellipse.radiusX);
    const radiusY = Math.round(this.ellipse.radiusY);
    const lineY = this.canvas.offsetHeight - code.bottomPadding - code.lineHeight / 2;
    const tokens = [
      { text: "ctx", color: colors.normalText },
      { text: ".", color: colors.punctuationGray },
      { text: "ellipse", color: colors.functionName },
      { text: "(", color: colors.bracket },
      { text: `${x}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${y}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${radiusX}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      { text: ` ${radiusY}`, color: colors.number },
      { text: ",", color: colors.punctuationGray },
      ...this.getAngleCodeTokens(this.rotationAngle, true),
      { text: ",", color: colors.punctuationGray },
      { text: " 0", color: colors.number },
      { text: ",", color: colors.punctuationGray },
      ...this.getAngleCodeTokens(2 * Math.PI, true),
      { text: ")", color: colors.bracket },
      { text: ";", color: colors.semicolon },
    ];

    this.ctx.save();
    this.ctx.font = code.font;
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "middle";
    this.drawTokenLine(code.leftPadding, lineY, tokens);
    this.ctx.restore();
  }

  drawTokenLine(startX, y, tokens) {
    let currentX = startX;
    tokens.forEach((token) => {
      if (token.gapBefore) {
        currentX += token.gapBefore;
      }
      this.ctx.fillStyle = token.color;
      this.ctx.fillText(token.text, currentX, y);
      currentX += this.ctx.measureText(token.text).width;
      if (token.gapAfter) {
        currentX += token.gapAfter;
      }
    });
  }

  draw() {
    this.ctx.clearRect(0, 0, this.canvas.offsetWidth, this.canvas.offsetHeight);
    this.drawEllipse();
    this.drawCenterLabel();
    this.drawSlider();
    this.drawCodePreview();
  }
}

// 初始化椭圆canvas
new EllipseCanvas("canvas-椭圆");

class 正多边形范例 {
  constructor() {
    this.canvas = document.getElementById("canvas-正多边形范例");
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);
    this.正圆 = {
      圆心: {
        x: this.canvas.offsetWidth / 2,
        y: this.canvas.offsetHeight / 2,
      },
      半径: 150,
      路径: null,
    };
    this.正多边形 = {
      顶点数量: 5,
      起始弧度: -Math.PI / 2,
    };

    // 初始化滑块控制
    this.初始化滑块控制();

    requestAnimationFrame(this.绘制全部.bind(this));
  }

  绘制正圆() {
    this.ctx.save();
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = "#fff3";
    this.ctx.fillStyle = "#fff1";
    this.正圆.路径 = new Path2D();
    this.正圆.路径.arc(this.正圆.圆心.x, this.正圆.圆心.y, this.正圆.半径, 0, 2 * Math.PI);
    this.ctx.stroke(this.正圆.路径);
    this.ctx.fill(this.正圆.路径);
    this.ctx.restore();
  }

  绘制正多边形() {
    this.ctx.save();
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = "lightskyblue";
    this.ctx.fillStyle = "#87cefa25";
    this.ctx.beginPath();
    for (let i = 0; i < this.正多边形.顶点数量; i++) {
      this.ctx.lineTo(
        this.正圆.圆心.x +
          this.正圆.半径 * Math.cos(this.正多边形.起始弧度 + (i * 2 * Math.PI) / this.正多边形.顶点数量),
        this.正圆.圆心.y +
          this.正圆.半径 * Math.sin(this.正多边形.起始弧度 + (i * 2 * Math.PI) / this.正多边形.顶点数量),
      );
    }
    this.ctx.closePath();
    this.ctx.stroke();
    this.ctx.fill();
    this.ctx.restore();
  }

  绘制起始弧度参考线() {
    this.ctx.save();
    const 虚线长度 = 10;
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = "#fff7";
    this.ctx.setLineDash([虚线长度, 虚线长度]);
    this.ctx.beginPath();
    this.ctx.moveTo(this.正圆.圆心.x, this.正圆.圆心.y);
    this.ctx.lineTo(
      this.正圆.圆心.x + this.正圆.半径 * Math.cos(this.正多边形.起始弧度),
      this.正圆.圆心.y + this.正圆.半径 * Math.sin(this.正多边形.起始弧度),
    );
    this.ctx.stroke();
    this.ctx.lineDashOffset = 虚线长度;
    this.ctx.strokeStyle = "#0007";
    this.ctx.stroke();
    this.ctx.restore();
  }

  绘制圆心() {
    this.ctx.save();
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = "#333";
    this.ctx.fillStyle = "#aaa";
    this.ctx.beginPath();
    this.ctx.arc(this.正圆.圆心.x, this.正圆.圆心.y, 7, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.fill();
    this.ctx.restore();
  }

  绘制正多边形顶点() {
    this.ctx.save();
    this.ctx.lineWidth = 2;
    for (let i = 0; i < this.正多边形.顶点数量; i++) {
      this.ctx.beginPath();
      const 顶点弧度 = this.正多边形.起始弧度 + (i * 2 * Math.PI) / this.正多边形.顶点数量;
      const 顶点坐标 = {
        x: this.正圆.圆心.x + this.正圆.半径 * Math.cos(顶点弧度),
        y: this.正圆.圆心.y + this.正圆.半径 * Math.sin(顶点弧度),
      };
      this.ctx.arc(顶点坐标.x, 顶点坐标.y, 5, 0, Math.PI * 2);
      this.ctx.closePath();
      this.ctx.fillStyle = "gold";
      this.ctx.fill();
      this.ctx.strokeStyle = "#fff7";
      this.ctx.stroke();
    }
    this.ctx.restore();
  }

  绘制顶点索引() {
    this.ctx.save();
    this.ctx.font = "14px 'Google Sans Code', sans-serif";
    this.ctx.fillStyle = "#aaa";
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";

    for (let i = 0; i < this.正多边形.顶点数量; i++) {
      const 顶点弧度 = this.正多边形.起始弧度 + (i * 2 * Math.PI) / this.正多边形.顶点数量;
      // 计算索引文本位置（在顶点外侧）
      const 索引偏移距离 = 20;
      const 索引坐标 = {
        x: this.正圆.圆心.x + (this.正圆.半径 + 索引偏移距离) * Math.cos(顶点弧度),
        y: this.正圆.圆心.y + (this.正圆.半径 + 索引偏移距离) * Math.sin(顶点弧度),
      };

      // 绘制索引文本
      this.ctx.fillText(i.toString(), 索引坐标.x, 索引坐标.y);
    }
    this.ctx.restore();
  }

  绘制全部() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.绘制正圆();
    this.绘制正多边形();
    this.绘制起始弧度参考线();
    this.绘制圆心();
    this.绘制正多边形顶点();
    this.绘制顶点索引();
  }

  初始化滑块控制() {
    // 获取滑块元素
    const 顶点数量滑块 = document.getElementById("顶点数量滑块");
    const 起始弧度滑块 = document.getElementById("起始弧度滑块");
    const 顶点数量显示 = document.getElementById("顶点数量显示");
    const 起始弧度显示 = document.getElementById("起始弧度显示");

    const 更新滑块填充 = (滑块) => {
      const 填充比例 = ((Number(滑块.value) - Number(滑块.min)) / (Number(滑块.max) - Number(滑块.min))) * 100;
      滑块.style.setProperty("--填充比例", `${填充比例}%`);
    };

    更新滑块填充(顶点数量滑块);
    更新滑块填充(起始弧度滑块);

    起始弧度滑块.addEventListener("invalid", (e) => e.preventDefault());

    // 顶点数量滑块事件
    顶点数量滑块.addEventListener("input", (e) => {
      更新滑块填充(e.currentTarget);
      const 新值 = parseInt(e.target.value);
      this.正多边形.顶点数量 = 新值;
      顶点数量显示.textContent = 新值;
      // 立即更新绘制
      requestAnimationFrame(this.绘制全部.bind(this));
    });

    // 起始弧度滑块事件
    起始弧度滑块.addEventListener("input", (e) => {
      更新滑块填充(e.currentTarget);
      const 新值 = parseFloat(e.target.value) / 100; // 转换为弧度
      this.正多边形.起始弧度 = 新值;
      // 更新显示文本
      if (Math.abs(新值) < 0.01) {
        起始弧度显示.textContent = "0";
      } else if (Math.abs(Math.abs(新值) - Math.PI) < 0.01) {
        起始弧度显示.textContent = 新值 > 0 ? "π" : "-π";
      } else if (Math.abs(Math.abs(新值) - Math.PI / 2) < 0.01) {
        起始弧度显示.textContent = 新值 > 0 ? "π/2" : "-π/2";
      } else if (Math.abs(Math.abs(新值) - Math.PI * 1.5) < 0.01) {
        起始弧度显示.textContent = 新值 > 0 ? "3π/2" : "-3π/2";
      } else if (Math.abs(Math.abs(新值) - Math.PI * 2) < 0.01) {
        起始弧度显示.textContent = 新值 > 0 ? "2π" : "-2π";
      } else {
        起始弧度显示.textContent = parseFloat(新值.toFixed(3)).toString();
      }
      // 立即更新绘制
      requestAnimationFrame(this.绘制全部.bind(this));
    });
  }
}

new 正多边形范例();

class 半径弧度算坐标 {
  constructor() {
    this.canvas = document.getElementById("canvas-半径弧度算坐标");
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);

    // 初始化参数
    this.圆心 = {
      x: this.canvas.offsetWidth / 2,
      y: this.canvas.offsetHeight / 2,
    };
    this.半径 = 275;
    this.顶点弧度 = 0;
    this.顶点半径 = 8;
    this.是否拖拽中 = false;
    this.鼠标悬停在顶点上 = false;
    this.最后鼠标位置 = null;

    // 绑定事件
    this.绑定事件();

    // 开始绘制循环
    this.绘制();
  }

  绑定事件() {
    this.canvas.addEventListener("mousedown", this.鼠标按下.bind(this));
    this.canvas.addEventListener("mousemove", this.鼠标移动.bind(this));
    this.canvas.addEventListener("mouseup", this.鼠标松开.bind(this));
    this.canvas.addEventListener("mouseleave", this.鼠标离开.bind(this));
  }

  鼠标按下(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * this.dpr) / this.dpr;
    const y = ((e.clientY - rect.top) * this.dpr) / this.dpr;

    // 检查是否点击在顶点上
    const 顶点坐标 = this.计算顶点坐标();
    const 距离 = Math.sqrt((x - 顶点坐标.x) ** 2 + (y - 顶点坐标.y) ** 2);

    if (距离 <= this.顶点半径) {
      this.是否拖拽中 = true;
    }
  }

  鼠标移动(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * this.dpr) / this.dpr;
    const y = ((e.clientY - rect.top) * this.dpr) / this.dpr;

    // 记录鼠标位置
    this.最后鼠标位置 = { x, y };

    // 检查鼠标是否悬停在顶点上
    const 顶点坐标 = this.计算顶点坐标();
    const 距离 = Math.sqrt((x - 顶点坐标.x) ** 2 + (y - 顶点坐标.y) ** 2);
    this.鼠标悬停在顶点上 = 距离 <= this.顶点半径;

    if (this.是否拖拽中) {
      // 计算新的弧度
      const dx = x - this.圆心.x;
      const dy = y - this.圆心.y;
      this.顶点弧度 = Math.atan2(dy, dx);
    }

    // 重新绘制
    this.绘制();
  }

  鼠标松开() {
    this.是否拖拽中 = false;

    // 松开鼠标后立即检查鼠标是否还在顶点上
    const 顶点坐标 = this.计算顶点坐标();
    const 鼠标位置 = this.获取鼠标位置();
    if (鼠标位置) {
      const 距离 = Math.sqrt((鼠标位置.x - 顶点坐标.x) ** 2 + (鼠标位置.y - 顶点坐标.y) ** 2);
      this.鼠标悬停在顶点上 = 距离 <= this.顶点半径;
      // 立即重新绘制以更新顶点颜色
      this.绘制();
    }
  }

  鼠标离开() {
    this.是否拖拽中 = false;
  }

  计算顶点坐标() {
    return {
      x: this.圆心.x + this.半径 * Math.cos(this.顶点弧度),
      y: this.圆心.y + this.半径 * Math.sin(this.顶点弧度),
    };
  }

  获取鼠标位置() {
    // 返回最后一次记录的鼠标位置
    return this.最后鼠标位置;
  }

  绘制提示() {
    this.ctx.save();
    this.ctx.font = "20px sans-serif";
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";
    this.ctx.fillStyle = "#ccc";
    this.ctx.fillText("拖拽顶点", this.canvas.offsetWidth / 2, 40);
    this.ctx.restore();
  }

  绘制圆() {
    this.ctx.save();
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = "#5af3";
    this.ctx.beginPath();
    this.ctx.arc(this.圆心.x, this.圆心.y, this.半径, 0, 2 * Math.PI);
    this.ctx.stroke();
    this.ctx.restore();
  }

  绘制圆心() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.arc(this.圆心.x, this.圆心.y, 7, 0, 2 * Math.PI);
    this.ctx.fillStyle = "#aaa";
    this.ctx.fill();
    this.ctx.restore();
  }

  绘制顶点() {
    this.ctx.save();
    const 顶点坐标 = this.计算顶点坐标();

    this.ctx.beginPath();
    this.ctx.arc(顶点坐标.x, 顶点坐标.y, this.顶点半径, 0, 2 * Math.PI);
    this.ctx.fillStyle = this.鼠标悬停在顶点上 || this.是否拖拽中 ? "gold" : "rgb(134, 94, 0)";
    this.ctx.fill();
    this.ctx.strokeStyle = "#fff";
    this.ctx.lineWidth = 1;
    this.ctx.stroke();
    this.ctx.restore();
  }

  绘制连线() {
    this.ctx.save();
    const 顶点坐标 = this.计算顶点坐标();

    // 黑白相间的虚线
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([10, 10]);
    this.ctx.strokeStyle = "#0008";
    this.ctx.beginPath();
    this.ctx.moveTo(this.圆心.x, this.圆心.y);
    this.ctx.lineTo(顶点坐标.x, 顶点坐标.y);
    this.ctx.stroke();

    this.ctx.lineDashOffset = 10;
    this.ctx.strokeStyle = "#fff8";
    this.ctx.stroke();

    this.ctx.restore();
  }

  绘制坐标示意线() {
    this.ctx.save();
    const 顶点坐标 = this.计算顶点坐标();

    // 横坐标示意线（绿色+透明虚线）
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([5, 5]);
    this.ctx.strokeStyle = "lightgreen";
    this.ctx.beginPath();
    this.ctx.moveTo(this.圆心.x, 顶点坐标.y);
    this.ctx.lineTo(顶点坐标.x, 顶点坐标.y);
    this.ctx.stroke();

    // 纵坐标示意线（蓝色+透明虚线）
    this.ctx.strokeStyle = "lightblue";
    this.ctx.beginPath();
    this.ctx.moveTo(this.圆心.x, this.圆心.y);
    this.ctx.lineTo(this.圆心.x, 顶点坐标.y);
    this.ctx.stroke();

    this.ctx.restore();
  }

  绘制公式文本() {
    this.ctx.save();
    const 顶点坐标 = this.计算顶点坐标();

    this.ctx.font = "14px 'Google Sans Code', 'Consolas', sans-serif";
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";

    // 根据顶点位置动态调整文本显示位置
    const 顶点在圆心上方 = 顶点坐标.y <= this.圆心.y;
    const 横坐标示意线在圆心左方 = 顶点坐标.x <= this.圆心.x;

    // 横坐标公式文本
    const 横坐标文本 = "Math.Cos(弧度) × 半径";
    const 横坐标文本Y = 顶点在圆心上方 ? 顶点坐标.y - 30 : 顶点坐标.y + 30;
    const 横坐标文本X = (this.圆心.x + 顶点坐标.x) / 2;

    // 绘制横坐标文本的圆角矩形底色
    this.ctx.save();
    this.ctx.fillStyle = "#ffffff1a";
    this.ctx.lineWidth = 1;

    // 测量文本尺寸
    const 横坐标文本尺寸 = this.ctx.measureText(横坐标文本);
    const 横坐标矩形宽度 = 横坐标文本尺寸.width + 20; // 左右各10px内边距
    const 横坐标矩形高度 = 横坐标文本尺寸.actualBoundingBoxAscent + 横坐标文本尺寸.actualBoundingBoxDescent + 15; // 上下各5px内边距

    // 绘制圆角矩形
    this.ctx.beginPath();
    this.ctx.roundRect(
      横坐标文本X - 横坐标矩形宽度 / 2,
      横坐标文本Y - 横坐标矩形高度 / 2,
      横坐标矩形宽度,
      横坐标矩形高度,
      7,
    );
    this.ctx.fill();
    this.ctx.restore();

    // 绘制横坐标文本
    this.ctx.fillStyle = "#90ee90cc";
    this.ctx.fillText(横坐标文本, 横坐标文本X, 横坐标文本Y);

    // 纵坐标公式文本
    const 纵坐标文本 = "Math.Sin(弧度) × 半径";
    const 纵坐标文本X = 横坐标示意线在圆心左方 ? this.圆心.x + 20 : this.圆心.x - 20;
    const 纵坐标文本Y = (this.圆心.y + 顶点坐标.y) / 2;

    // 绘制纵坐标文本的圆角矩形底色
    this.ctx.save();
    this.ctx.fillStyle = "#ffffff1a";
    this.ctx.lineWidth = 1;

    // 测量文本尺寸
    const 纵坐标文本尺寸 = this.ctx.measureText(纵坐标文本);
    const 纵坐标矩形宽度 = 纵坐标文本尺寸.width + 20; // 左右各10px内边距
    const 纵坐标矩形高度 = 纵坐标文本尺寸.actualBoundingBoxAscent + 纵坐标文本尺寸.actualBoundingBoxDescent + 15; // 上下各5px内边距

    // 绘制圆角矩形
    this.ctx.beginPath();
    this.ctx.roundRect(
      纵坐标文本X - (横坐标示意线在圆心左方 ? 0 : 纵坐标矩形宽度),
      纵坐标文本Y - 纵坐标矩形高度 / 2,
      纵坐标矩形宽度,
      纵坐标矩形高度,
      7,
    );
    this.ctx.fill();
    this.ctx.restore();

    // 绘制纵坐标文本
    this.ctx.fillStyle = "#add8e6cc";
    this.ctx.textAlign = 横坐标示意线在圆心左方 ? "left" : "right";
    this.ctx.fillText(纵坐标文本, 纵坐标文本X + (this.ctx.textAlign === "left" ? 10 : -10), 纵坐标文本Y);

    this.ctx.restore();
  }

  绘制() {
    // 清空画布
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // 绘制各个元素
    this.绘制提示();
    this.绘制圆();
    this.绘制连线();
    this.绘制坐标示意线();
    this.绘制公式文本();
    this.绘制顶点();
    this.绘制圆心();
  }
}

new 半径弧度算坐标();

class 正六边形范例 {
  constructor() {
    this.canvas = document.getElementById("canvas-正六边形");
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);
    this.正多边形 = {
      圆心: {
        x: this.canvas.offsetWidth / 2,
        y: this.canvas.offsetHeight / 2,
      },
      半径: 150,
      起始弧度: -Math.PI / 2,
      顶点数量: 6,
      顶点坐标组: [],
    };

    requestAnimationFrame(this.绘制全部.bind(this));
  }

  绘制圆周() {
    this.ctx.save();
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = "#5af3";
    this.ctx.beginPath();
    this.ctx.arc(this.正多边形.圆心.x, this.正多边形.圆心.y, this.正多边形.半径, 0, 2 * Math.PI);
    this.ctx.stroke();
    this.ctx.restore();
  }

  绘制圆心() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.arc(this.正多边形.圆心.x, this.正多边形.圆心.y, 7, 0, 2 * Math.PI);
    this.ctx.fillStyle = "#aaa";
    this.ctx.fill();
    this.ctx.restore();
  }

  初始化多边形顶点() {
    this.正多边形.顶点坐标组 = [];
    const 弧度偏移量 = (2 * Math.PI) / this.正多边形.顶点数量;
    for (let i = 0; i < this.正多边形.顶点数量; i++) {
      const 顶点弧度 = this.正多边形.起始弧度 + i * 弧度偏移量;
      const 顶点坐标 = {
        x: this.正多边形.圆心.x + this.正多边形.半径 * Math.cos(顶点弧度),
        y: this.正多边形.圆心.y + this.正多边形.半径 * Math.sin(顶点弧度),
      };
      this.正多边形.顶点坐标组.push(顶点坐标);
    }
  }

  绘制多边形() {
    this.ctx.save();
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = "lightskyblue";
    this.ctx.fillStyle = "#87cefa25";
    this.ctx.beginPath();

    // 移动到第一个顶点
    this.ctx.moveTo(this.正多边形.顶点坐标组[0].x, this.正多边形.顶点坐标组[0].y);

    // 连接所有顶点
    for (let i = 1; i < this.正多边形.顶点坐标组.length; i++) {
      this.ctx.lineTo(this.正多边形.顶点坐标组[i].x, this.正多边形.顶点坐标组[i].y);
    }

    // 闭合路径
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.restore();
  }

  绘制顶点() {
    this.ctx.save();
    this.ctx.lineWidth = 2;

    for (let i = 0; i < this.正多边形.顶点坐标组.length; i++) {
      const 顶点坐标 = this.正多边形.顶点坐标组[i];

      this.ctx.beginPath();
      this.ctx.arc(顶点坐标.x, 顶点坐标.y, 5, 0, Math.PI * 2);
      this.ctx.fillStyle = "gold";
      this.ctx.fill();
      this.ctx.strokeStyle = "#fff";
      this.ctx.stroke();

      // 绘制顶点索引
      this.ctx.font = "14px 'Google Sans Code', 'Consolas', sans-serif";
      this.ctx.fillStyle = "#fffa";
      this.ctx.textAlign = "center";
      this.ctx.textBaseline = "middle";

      this.绘制索引(i);
    }

    this.ctx.restore();
  }

  绘制索引(i) {
    const 索引偏移距离 = 20;
    const 弧度偏移量 = (2 * Math.PI) / this.正多边形.顶点数量;
    const 顶点弧度 = this.正多边形.起始弧度 + i * 弧度偏移量;
    const 水平偏移 = Math.cos(顶点弧度) * (this.正多边形.半径 + 索引偏移距离);
    const 垂直偏移 = Math.sin(顶点弧度) * (this.正多边形.半径 + 索引偏移距离);
    const 索引坐标 = {
      x: this.正多边形.圆心.x + 水平偏移,
      y: this.正多边形.圆心.y + 垂直偏移,
    };

    this.ctx.fillText(i.toString(), 索引坐标.x, 索引坐标.y);
  }

  绘制全部() {
    // 清空画布
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // 初始化顶点
    this.初始化多边形顶点();

    // 绘制各个元素
    this.绘制圆周();
    this.绘制多边形();
    this.绘制圆心();
    this.绘制顶点();
  }
}

new 正六边形范例();

class TextAlignmentDemo {
  constructor() {
    this.canvas = document.getElementById("canvas-text");
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;
    this.cssWidth = this.canvas.offsetWidth;
    this.cssHeight = this.canvas.offsetHeight;

    // 设置canvas尺寸
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);

    // 文本设置
    this.text = "ABgfjpyZ-水平与垂直";
    this.centerX = this.canvas.offsetWidth / 2;
    this.centerY = this.canvas.offsetHeight / 2;

    // 单选框设置
    this.textAlignOptions = ["left", "right", "center", "start", "end"];
    this.textBaselineOptions = ["top", "hanging", "middle", "alphabetic", "ideographic", "bottom"];
    this.selectedTextAlign = "start";
    this.selectedTextBaseline = "alphabetic";

    // 单选框尺寸和位置
    this.radioSize = 12;
    this.radioSpacing = 20;
    this.radioGroupSpacing = 40;

    // 存储单选框坐标和尺寸信息
    this.textAlignRadioBoxes = [];
    this.textBaselineRadioBoxes = [];

    // 跟踪鼠标悬停状态
    this.hoveredTextAlign = null;
    this.hoveredTextBaseline = null;
    this.hoveredCheckbox = false;

    // 复选框设置
    this.showTextCoordinate = true; // 默认选中

    this.init();
  }

  init() {
    this.draw();
    this.addEventListeners();
  }

  draw() {
    // 清空canvas
    this.ctx.clearRect(0, 0, this.canvas.offsetWidth, this.canvas.offsetHeight);

    // 绘制主文本
    this.ctx.font = "bold 30px 'Consolas', sans-serif";
    this.ctx.fillStyle = "#abc";
    this.ctx.strokeStyle = "firebrick";
    this.ctx.lineWidth = 1;
    this.ctx.textBaseline = this.selectedTextBaseline;
    this.ctx.textAlign = this.selectedTextAlign;

    this.ctx.fillText(this.text, this.centerX, this.centerY);
    this.ctx.strokeText(this.text, this.centerX, this.centerY);

    // 绘制基准线和坐标点
    this.ctx.save();
    this.ctx.strokeStyle = "#4d87";
    this.ctx.beginPath();
    this.ctx.moveTo(0, this.centerY);
    this.ctx.lineTo(this.cssWidth, this.centerY);
    this.ctx.stroke();
    this.ctx.moveTo(this.centerX, this.centerY + 50);
    this.ctx.lineTo(this.centerX, this.centerY - 50);
    this.ctx.stroke();

    // 根据复选框状态决定是否绘制坐标点
    if (this.showTextCoordinate) {
      this.ctx.beginPath();
      this.ctx.arc(this.centerX, this.centerY, 6, 0, Math.PI * 2);
      this.ctx.fillStyle = "gold";
      this.ctx.fill();
    }
    this.ctx.restore();

    // 绘制单选框
    this.drawRadioGroups();
    this.drawCodePreview();
  }

  drawCodePreview() {
    const colors = {
      normalText: "#e6edf3",
      functionName: "#79c0ff",
      punctuationGray: "#8b949e",
      operator: "lightseagreen",
      string: "#a5d6a7",
      semicolon: "silver",
    };
    const createTokens = (property, value) => [
      { text: "ctx", color: colors.normalText },
      { text: ".", color: colors.punctuationGray },
      { text: property, color: colors.functionName },
      { text: " = ", color: colors.operator },
      { text: `"${value}"`, color: colors.string },
      { text: ";", color: colors.semicolon },
    ];
    const lines = [
      createTokens("textAlign", this.selectedTextAlign),
      createTokens("textBaseline", this.selectedTextBaseline),
    ];
    const lineHeight = 22;
    const lastLineY = this.canvas.offsetHeight - 16 - lineHeight / 2;

    this.ctx.save();
    this.ctx.font = "14px 'Google Sans Code', 'Consolas', monospace";
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "middle";
    lines.forEach((tokens, lineIndex) => {
      let currentX = 16;
      const y = lastLineY - (lines.length - 1 - lineIndex) * lineHeight;
      tokens.forEach((token) => {
        this.ctx.fillStyle = token.color;
        this.ctx.fillText(token.text, currentX, y);
        currentX += this.ctx.measureText(token.text).width;
      });
    });
    this.ctx.restore();
  }

  drawRadioGroups() {
    const startX = 20;
    const startY = 20;

    // 先绘制标题（位置固定）
    this.ctx.font = "14px 微软雅黑, sans-serif";
    this.ctx.fillStyle = "white";
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "top";
    this.ctx.fillText("水平对齐：", startX, startY);
    this.ctx.fillText("垂直基线：", startX, startY + this.radioGroupSpacing + 10);

    // 设置字体用于测量文本宽度
    this.ctx.font = "14px 'Google Sans Code', 'Consolas', monospace";
    const radioHeight = 30; // 字体大小 + 10 + 5

    // 清空存储的单选框信息
    this.textAlignRadioBoxes = [];
    this.textBaselineRadioBoxes = [];
    this.checkboxInfo = null;

    // 绘制水平对齐单选框组
    let currentX = startX + 80; // 标题右边开始
    this.textAlignOptions.forEach((option, index) => {
      // 测量当前选项的文本宽度
      const textMetrics = this.ctx.measureText(option);
      const radioWidth = textMetrics.width + 20;

      const x = currentX + radioWidth / 2;
      const y = startY + 7; // 调整Y坐标，让文本在单选框中心

      // 记录单选框坐标和尺寸信息
      this.textAlignRadioBoxes.push({
        option: option,
        x: currentX,
        y: y - radioHeight / 2,
        width: radioWidth,
        height: radioHeight,
      });

      // 如果选中，先绘制背景矩形
      if (option === this.selectedTextAlign) {
        this.ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
        this.ctx.fillRect(currentX, y - radioHeight / 2, radioWidth, radioHeight);
      }
      // 如果悬停，绘制悬停背景
      else if (option === this.hoveredTextAlign) {
        this.ctx.fillStyle = "#fff2";
        this.ctx.fillRect(currentX, y - radioHeight / 2, radioWidth, radioHeight);
      }

      // 绘制边框
      this.ctx.strokeStyle = "#888";
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(currentX, y - radioHeight / 2, radioWidth, radioHeight);

      // 绘制文本
      this.ctx.fillStyle = option === this.selectedTextAlign ? "white" : "#aaa";
      this.ctx.textAlign = "center";
      this.ctx.textBaseline = "middle";
      this.ctx.fillText(option, x, y);

      // 更新下一个单选框的起始位置（无空隙）
      currentX += radioWidth;
    });

    // 绘制垂直基线单选框组
    currentX = startX + 80; // 标题右边开始
    this.textBaselineOptions.forEach((option, index) => {
      // 测量当前选项的文本宽度
      const textMetrics = this.ctx.measureText(option);
      const radioWidth = textMetrics.width + 20;

      const x = currentX + radioWidth / 2;
      const y = startY + this.radioGroupSpacing + 17; // 调整Y坐标，让文本在单选框中心

      // 记录单选框坐标和尺寸信息
      this.textBaselineRadioBoxes.push({
        option: option,
        x: currentX,
        y: y - radioHeight / 2,
        width: radioWidth,
        height: radioHeight,
      });

      // 如果选中，先绘制背景矩形
      if (option === this.selectedTextBaseline) {
        this.ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
        this.ctx.fillRect(currentX, y - radioHeight / 2, radioWidth, radioHeight);
      }
      // 如果悬停，绘制悬停背景
      else if (option === this.hoveredTextBaseline) {
        this.ctx.fillStyle = "#fff1";
        this.ctx.fillRect(currentX, y - radioHeight / 2, radioWidth, radioHeight);
      }

      // 绘制边框
      this.ctx.strokeStyle = "#888";
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(currentX, y - radioHeight / 2, radioWidth, radioHeight);

      // 绘制文本
      this.ctx.fillStyle = option === this.selectedTextBaseline ? "white" : "#aaa";
      this.ctx.textAlign = "center";
      this.ctx.textBaseline = "middle";
      this.ctx.fillText(option, x, y);

      // 更新下一个单选框的起始位置（无空隙）
      currentX += radioWidth;
    });

    // 绘制复选框
    const checkboxY = startY + this.radioGroupSpacing + 60;
    const checkboxSize = 16;
    const checkboxX = startX;

    // 如果悬停，绘制悬停背景
    if (this.hoveredCheckbox) {
      this.ctx.fillStyle = "#fff1";
      this.ctx.fillRect(checkboxX, checkboxY, checkboxSize, checkboxSize);
    }

    // 绘制复选框边框
    this.ctx.strokeStyle = "#888";
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(checkboxX, checkboxY, checkboxSize, checkboxSize);

    // 如果选中，绘制勾选标记
    if (this.showTextCoordinate) {
      // 绘制打勾
      this.ctx.strokeStyle = "white";
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(checkboxX + 3, checkboxY + 8);
      this.ctx.lineTo(checkboxX + 7, checkboxY + 12);
      this.ctx.lineTo(checkboxX + 13, checkboxY + 5);
      this.ctx.stroke();
    }

    // 绘制复选框文本
    this.ctx.font = "14px 微软雅黑, sans-serif";
    this.ctx.fillStyle = "white";
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "top";
    this.ctx.fillText("显示文本坐标", checkboxX + checkboxSize + 8, checkboxY + 2);

    // 记录复选框信息（包括文本区域）
    this.checkboxInfo = {
      x: checkboxX,
      y: checkboxY,
      width: checkboxSize + 8 + this.ctx.measureText("显示文本坐标").width, // 复选框 + 间距 + 文本宽度
      height: checkboxSize,
    };
  }

  addEventListeners() {
    this.canvas.addEventListener("click", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // 检查水平对齐单选框点击
      this.textAlignRadioBoxes.forEach((radioBox) => {
        if (
          x >= radioBox.x &&
          x <= radioBox.x + radioBox.width &&
          y >= radioBox.y &&
          y <= radioBox.y + radioBox.height
        ) {
          this.selectedTextAlign = radioBox.option;
          this.draw();
          return;
        }
      });

      // 检查垂直基线单选框点击
      this.textBaselineRadioBoxes.forEach((radioBox) => {
        if (
          x >= radioBox.x &&
          x <= radioBox.x + radioBox.width &&
          y >= radioBox.y &&
          y <= radioBox.y + radioBox.height
        ) {
          this.selectedTextBaseline = radioBox.option;
          this.draw();
          return;
        }
      });

      // 检查复选框点击
      if (
        this.checkboxInfo &&
        x >= this.checkboxInfo.x &&
        x <= this.checkboxInfo.x + this.checkboxInfo.width &&
        y >= this.checkboxInfo.y &&
        y <= this.checkboxInfo.y + this.checkboxInfo.height
      ) {
        this.showTextCoordinate = !this.showTextCoordinate;
        this.draw();
        return;
      }
    });

    // 添加鼠标移动事件监听器
    this.canvas.addEventListener("mousemove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      let isOverRadioBox = false;
      let newHoveredTextAlign = null;
      let newHoveredTextBaseline = null;
      let newHoveredCheckbox = false;

      // 检查是否在水平对齐单选框上
      this.textAlignRadioBoxes.forEach((radioBox) => {
        if (
          x >= radioBox.x &&
          x <= radioBox.x + radioBox.width &&
          y >= radioBox.y &&
          y <= radioBox.y + radioBox.height
        ) {
          isOverRadioBox = true;
          newHoveredTextAlign = radioBox.option;
        }
      });

      // 检查是否在垂直基线单选框上
      this.textBaselineRadioBoxes.forEach((radioBox) => {
        if (
          x >= radioBox.x &&
          x <= radioBox.x + radioBox.width &&
          y >= radioBox.y &&
          y <= radioBox.y + radioBox.height
        ) {
          isOverRadioBox = true;
          newHoveredTextBaseline = radioBox.option;
        }
      });

      // 检查是否在复选框上
      if (
        this.checkboxInfo &&
        x >= this.checkboxInfo.x &&
        x <= this.checkboxInfo.x + this.checkboxInfo.width &&
        y >= this.checkboxInfo.y &&
        y <= this.checkboxInfo.y + this.checkboxInfo.height
      ) {
        newHoveredCheckbox = true;
      }

      // 更新悬停状态
      if (
        this.hoveredTextAlign !== newHoveredTextAlign ||
        this.hoveredTextBaseline !== newHoveredTextBaseline ||
        this.hoveredCheckbox !== newHoveredCheckbox
      ) {
        this.hoveredTextAlign = newHoveredTextAlign;
        this.hoveredTextBaseline = newHoveredTextBaseline;
        this.hoveredCheckbox = newHoveredCheckbox;
        this.draw(); // 重新绘制以显示悬停效果
      }

      // 设置光标样式
      if (isOverRadioBox || newHoveredCheckbox) {
        this.canvas.style.cursor = 'url("/Images/Common/鼠标-指向.cur"), pointer';
      } else {
        this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
      }
    });
  }
}

// 初始化应用
new TextAlignmentDemo();

class canvasClear {
  constructor() {
    this.canvas = document.getElementById("canvas-clearRect");
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);
    this.鼠标已按下 = false;
    this.拖拽中 = false;
    this.在视口内 = false;
    this.鼠标位于清空区域内 = false;
    this.之前描边宽度 = 1;
    this.鼠标坐标 = {
      x: 0,
      y: 0,
    };
    this.边界矩形 = this.canvas.getBoundingClientRect();
    this.演示圆 = {
      半径: 100,
      圆心: {
        x: this.canvas.offsetWidth / 2,
        y: this.canvas.offsetHeight / 2,
      },
    };
    this.清空区域 = {
      x: this.演示圆.圆心.x,
      y: this.演示圆.圆心.y,
      width: this.演示圆.半径,
      height: this.演示圆.半径,
      描边宽度: 1,
      描边颜色: "gray",
      描边虚线长度间隔: [10, 7],
    };
    this.鼠标与清空区域偏移 = {
      水平: 0,
      垂直: 0,
    };
    this.ctx.lineWidth = this.清空区域.描边宽度;
    this.绘制清空区域描边复选框 = document.getElementById("清空区域描边");

    this.绘制全部();
    this.设置交叉观察器();
    this.设置事件绑定();
  }

  清空画布() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  绘制全部() {
    this.清空画布();
    this.绘制正圆();
    this.清空指定区域();
    this.绘制代码();
  }

  绘制代码() {
    this.ctx.save();
    this.ctx.font = "14px 'Google Sans Code', 'JetBrains Mono', Consolas, monospace";
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "bottom";

    const clearRectX = Math.round(this.清空区域.x);
    const clearRectY = Math.round(this.清空区域.y);
    const clearRectWidth = Math.round(this.清空区域.width);
    const clearRectHeight = Math.round(this.清空区域.height);

    const codeText = `ctx.clearRect(${clearRectX}, ${clearRectY}, ${clearRectWidth}, ${clearRectHeight})`;
    const 函数名起始索引 = codeText.indexOf("clearRect");
    const 函数名结束索引 = 函数名起始索引 + "clearRect".length;
    const y = this.canvas.offsetHeight - 20;
    let currentX = 20; // 距离左边界20px

    const charColorMap = [
      { regex: /[.]/, color: "#ff6b6b" },
      { regex: /[()]/, color: "#4ecdc4" },
      { regex: /[,]/, color: "#598a59ff" },
      { regex: /[0-9]/, color: "darkgoldenrod" },
      { regex: /[-]/, color: "gray" },
    ];

    for (let i = 0; i < codeText.length; i++) {
      const char = codeText[i];
      let fillStyle = i >= 函数名起始索引 && i < 函数名结束索引 ? "#79c0ff" : "silver";

      for (const { regex, color } of charColorMap) {
        if (regex.test(char)) {
          fillStyle = color;
          break;
        }
      }

      this.ctx.fillStyle = fillStyle;
      this.ctx.fillText(char, currentX, y);
      currentX += this.ctx.measureText(char).width;
    }

    this.ctx.restore();
  }

  绘制正圆() {
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.strokeStyle = "gold";
    this.ctx.fillStyle = "darkgreen";
    this.ctx.arc(this.演示圆.圆心.x, this.演示圆.圆心.y, this.演示圆.半径, 0, 2 * Math.PI);
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.restore();
  }

  清空指定区域() {
    const 描边半宽 = this.之前描边宽度 / 2;
    this.ctx.clearRect(
      this.清空区域.x - 描边半宽,
      this.清空区域.y - 描边半宽,
      this.清空区域.width + this.之前描边宽度,
      this.清空区域.height + this.之前描边宽度,
    );
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.strokeStyle = this.清空区域.描边颜色;
    this.ctx.lineWidth = this.清空区域.描边宽度;
    this.之前描边宽度 = this.ctx.lineWidth;
    this.ctx.setLineDash(this.清空区域.描边虚线长度间隔);
    if (this.绘制清空区域描边复选框.checked) {
      this.ctx.strokeRect(this.清空区域.x, this.清空区域.y, this.清空区域.width, this.清空区域.height);
    }
    this.ctx.restore();
  }

  获取鼠标坐标(e) {
    this.鼠标坐标.x = e.clientX - this.边界矩形.left;
    this.鼠标坐标.y = e.clientY - this.边界矩形.top;
  }

  获取边界矩形() {
    this.边界矩形 = this.canvas.getBoundingClientRect();
  }

  设置事件绑定() {
    window.addEventListener("scroll", () => {
      if (this.在视口内) {
        this.获取边界矩形();
      }
    });

    this.canvas.addEventListener("mousedown", () => {
      this.鼠标已按下 = true;
      if (this.鼠标位于清空区域内) {
        this.拖拽中 = true;
        this.canvas.style.cursor = 'url("/Images/Common/鼠标-拖拽.cur"), grab';
        this.鼠标与清空区域偏移.水平 = this.鼠标坐标.x - this.清空区域.x;
        this.鼠标与清空区域偏移.垂直 = this.鼠标坐标.y - this.清空区域.y;
      }
    });

    this.canvas.addEventListener("mouseleave", () => {
      this.鼠标已按下 = false;
      this.拖拽中 = false;
    });

    this.canvas.addEventListener("mouseup", () => {
      this.鼠标已按下 = false;
      this.拖拽中 = false;
      this.canvas.style.cursor = 'url("/Images/Common/鼠标-默认.cur"), auto';
    });

    this.canvas.addEventListener("mousemove", (e) => {
      this.获取鼠标坐标(e);
      const 鼠标悬停于清空区域内 = this.鼠标在清空区域内();
      if (this.拖拽中) {
        this.清空区域.x = this.鼠标坐标.x - this.鼠标与清空区域偏移.水平;
        this.清空区域.y = this.鼠标坐标.y - this.鼠标与清空区域偏移.垂直;
        this.绘制全部();
        this.高亮描边清空区域();
        this.绘制代码();
      }
      if (鼠标悬停于清空区域内 === this.鼠标位于清空区域内) {
        return;
      }
      if (鼠标悬停于清空区域内 && !this.鼠标位于清空区域内) {
        this.高亮描边清空区域();
      } else {
        this.清空指定区域();
      }
      this.鼠标位于清空区域内 = 鼠标悬停于清空区域内;
    });

    this.绘制清空区域描边复选框.addEventListener("change", () => {
      this.绘制全部();
    });
  }

  鼠标在清空区域内() {
    return (
      this.鼠标坐标.x >= this.清空区域.x &&
      this.鼠标坐标.x <= this.清空区域.x + this.清空区域.width &&
      this.鼠标坐标.y >= this.清空区域.y &&
      this.鼠标坐标.y <= this.清空区域.y + this.清空区域.height
    );
  }

  高亮描边清空区域() {
    const 描边半宽 = this.之前描边宽度 / 2;
    this.ctx.clearRect(
      this.清空区域.x - 描边半宽,
      this.清空区域.y - 描边半宽,
      this.清空区域.width + this.之前描边宽度,
      this.清空区域.height + this.之前描边宽度,
    );
    this.ctx.save();
    this.ctx.lineWidth = 2;
    this.之前描边宽度 = this.ctx.lineWidth;
    this.ctx.strokeStyle = "silver";
    this.ctx.setLineDash(this.清空区域.描边虚线长度间隔);
    if (this.绘制清空区域描边复选框.checked) {
      this.ctx.strokeRect(this.清空区域.x, this.清空区域.y, this.清空区域.width, this.清空区域.height);
    }
    this.ctx.restore();
  }

  设置交叉观察器() {
    const 回调 = (entries) => {
      for (const entry of entries) {
        this.在视口内 = entry.isIntersecting;
      }
    };

    const 选项 = {
      threshold: 0.01,
    };

    const 交叉观察器 = new IntersectionObserver(回调, 选项);
    交叉观察器.observe(this.canvas);
  }
}

new canvasClear();

class ClosePathDemo {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;
    this.isClosePathEnabled = true;

    this.initCanvas();
    this.createCheckbox();
    this.draw();
  }

  initCanvas() {
    this.canvas.width = this.canvas.offsetWidth * this.dpr;
    this.canvas.height = this.canvas.offsetHeight * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);
  }

  createCheckbox() {
    // 设置复选框的位置和尺寸
    this.checkboxX = 10;
    this.checkboxY = 10;
    this.checkboxSize = 16;
    this.checkboxPadding = 8;
    this.isHovered = false;

    // 绑定鼠标点击事件
    this.canvas.addEventListener("click", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) * (this.canvas.width / rect.width)) / this.dpr;
      const y = ((e.clientY - rect.top) * (this.canvas.height / rect.height)) / this.dpr;

      // 检查是否点击在复选框区域
      const checkboxAreaWidth = this.checkboxSize + this.checkboxPadding * 2 + 60; // 60是文字宽度估算
      const checkboxAreaHeight = this.checkboxSize + this.checkboxPadding * 2;

      if (
        x >= this.checkboxX &&
        x <= this.checkboxX + checkboxAreaWidth &&
        y >= this.checkboxY &&
        y <= this.checkboxY + checkboxAreaHeight
      ) {
        this.isClosePathEnabled = !this.isClosePathEnabled;
        this.draw();
      }
    });

    // 绑定鼠标移动事件来检测悬停
    this.canvas.addEventListener("mousemove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) * (this.canvas.width / rect.width)) / this.dpr;
      const y = ((e.clientY - rect.top) * (this.canvas.height / rect.height)) / this.dpr;

      // 检查是否悬停在复选框区域
      const checkboxAreaWidth = this.checkboxSize + this.checkboxPadding * 2 + 60;
      const checkboxAreaHeight = this.checkboxSize + this.checkboxPadding * 2;

      const wasHovered = this.isHovered;
      this.isHovered =
        x >= this.checkboxX &&
        x <= this.checkboxX + checkboxAreaWidth &&
        y >= this.checkboxY &&
        y <= this.checkboxY + checkboxAreaHeight;

      // 如果悬停状态改变，重新绘制
      if (wasHovered !== this.isHovered) {
        this.draw();
      }
    });

    // 绑定鼠标离开事件
    this.canvas.addEventListener("mouseleave", () => {
      if (this.isHovered) {
        this.isHovered = false;
        this.draw();
      }
    });
  }

  draw() {
    // 清除画布
    this.ctx.clearRect(0, 0, this.canvas.width / this.dpr, this.canvas.height / this.dpr);

    // 绘制复选框
    this.drawCheckbox();

    // 设置样式
    this.ctx.fillStyle = "darkgreen";
    this.ctx.strokeStyle = "gold";
    this.ctx.lineWidth = 2;

    // 开始路径
    this.ctx.beginPath();
    this.ctx.moveTo(200, 200);
    this.ctx.lineTo(350, 100);
    this.ctx.lineTo(500, 250);

    // 根据复选框状态决定是否闭合路径
    if (this.isClosePathEnabled) {
      this.ctx.closePath();
    }

    // 填充和描边
    this.ctx.fill();
    this.ctx.stroke();
  }

  drawCheckbox() {
    // 保存当前状态
    this.ctx.save();

    // 根据状态确定颜色
    let fillColor, strokeColor;

    if (this.isClosePathEnabled) {
      // 选中状态
      if (this.isHovered) {
        fillColor = "#3E8D42"; // 悬停时的绿色填充
        strokeColor = "#3E8D42"; // 悬停时的深绿色边框
      } else {
        fillColor = "#2E7D32"; // 选中时的绿色填充
        strokeColor = "#2E7D32"; // 选中时的深绿色边框
      }
    } else {
      // 未选中状态
      if (this.isHovered) {
        fillColor = "#fff2"; // 悬停时的浅灰色填充
        strokeColor = "#aaa"; // 悬停时的灰色边框
      } else {
        fillColor = "transparent"; // 未选中时透明填充
        strokeColor = "#888"; // 未选中时的灰色边框
      }
    }

    // 绘制复选框填充
    if (fillColor !== "transparent") {
      this.ctx.fillStyle = fillColor;
      this.ctx.fillRect(
        this.checkboxX + this.checkboxPadding,
        this.checkboxY + this.checkboxPadding,
        this.checkboxSize,
        this.checkboxSize,
      );
    }

    // 绘制复选框边框
    this.ctx.strokeStyle = strokeColor;
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(
      this.checkboxX + this.checkboxPadding,
      this.checkboxY + this.checkboxPadding,
      this.checkboxSize,
      this.checkboxSize,
    );

    // 如果选中，绘制对勾
    if (this.isClosePathEnabled) {
      this.ctx.strokeStyle = "white";
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(
        this.checkboxX + this.checkboxPadding + 3,
        this.checkboxY + this.checkboxPadding + this.checkboxSize / 2,
      );
      this.ctx.lineTo(
        this.checkboxX + this.checkboxPadding + this.checkboxSize / 2 - 1,
        this.checkboxY + this.checkboxPadding + this.checkboxSize - 4,
      );
      this.ctx.lineTo(
        this.checkboxX + this.checkboxPadding + this.checkboxSize - 3,
        this.checkboxY + this.checkboxPadding + 4,
      );
      this.ctx.stroke();
    }

    // 绘制文字
    this.ctx.fillStyle = "white";
    this.ctx.font = "16px sans-serif";
    this.ctx.fillText(
      "闭合路径",
      this.checkboxX + this.checkboxPadding + this.checkboxSize + 8,
      this.checkboxY + this.checkboxPadding + this.checkboxSize - 2,
    );

    // 恢复状态
    this.ctx.restore();
  }
}

// 创建实例
new ClosePathDemo("canvas-closePath");
