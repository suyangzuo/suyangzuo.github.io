(() => {
  const 展示区 = document.querySelector('figure[data-desc="游戏手柄"]');
  if (!展示区) return;

  const 预览 = 展示区.querySelector("iframe[data-手柄预览]");
  const 型号选择器 = 展示区.querySelector(".手柄型号选择器");
  if (!预览 || !型号选择器) return;

  const 单选框组 = 型号选择器.querySelectorAll('input[type="radio"]');
  const 设置载入状态 = (载入中) => {
    for (const 单选框 of 单选框组) {
      单选框.disabled = 载入中;
    }
    型号选择器.setAttribute("aria-busy", String(载入中));
    型号选择器.setAttribute("aria-disabled", String(载入中));
  };

  预览.addEventListener("load", () => {
    设置载入状态(false);
  });

  型号选择器.addEventListener("change", (event) => {
    const 选项 = event.target;
    if (!(选项 instanceof HTMLInputElement) || 选项.type !== "radio" || 选项.disabled) return;

    设置载入状态(true);
    const 页面地址 = new URL(选项.dataset.页面, 预览.src);
    预览.src = 页面地址.href;
    预览.title = `${选项.value}手柄`;
  });
})();
