(() => {
  const 展示区 = document.querySelector('figure[data-desc="游戏手柄"]');
  if (!展示区) return;

  const 预览 = 展示区.querySelector("iframe[data-手柄预览]");
  const 型号选择器 = 展示区.querySelector(".手柄型号选择器");
  if (!预览 || !型号选择器) return;

  const 单选框组 = 型号选择器.querySelectorAll('input[type="radio"]');
  const 型号存储键 = "Gamepad API.手柄型号";
  const 设置载入状态 = (载入中) => {
    展示区.inert = 载入中;
    展示区.setAttribute("aria-busy", String(载入中));
    for (const 单选框 of 单选框组) {
      单选框.disabled = 载入中;
    }
    型号选择器.setAttribute("aria-busy", String(载入中));
    型号选择器.setAttribute("aria-disabled", String(载入中));
  };

  const 切换型号 = (选项) => {
    设置载入状态(true);
    const 页面地址 = new URL(选项.dataset.页面, window.location.origin);
    预览.src = 页面地址.href;
    预览.title = `${选项.value}手柄`;
  };

  window.addEventListener("message", (event) => {
    if (event.source !== 预览.contentWindow || event.data?.type !== "Gamepad API.场景初始化结束") return;
    设置载入状态(false);
  });

  const 已保存型号 = localStorage.getItem(型号存储键);
  const 初始选项 =
    Array.from(单选框组).find((选项) => 选项.value === 已保存型号) ||
    型号选择器.querySelector('input[type="radio"]:checked');
  if (初始选项) {
    for (const 选项 of 单选框组) {
      选项.checked = 选项 === 初始选项;
    }
    切换型号(初始选项);
  }

  型号选择器.addEventListener("change", (event) => {
    const 选项 = event.target;
    if (!(选项 instanceof HTMLInputElement) || 选项.type !== "radio" || 选项.disabled) return;

    localStorage.setItem(型号存储键, 选项.value);
    切换型号(选项);
  });
})();
