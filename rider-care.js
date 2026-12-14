export function calculate({ orders, minutes, hourly, allocation }) {
  const hours = orders * minutes / 60;
  const value = hours * hourly;
  const reward = value * allocation / 100;
  return { hours, value, reward, remaining: value - reward };
}

const number = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const integer = new Intl.NumberFormat('zh-CN');

export function initializeSimulator(root = document) {
  const form = root.querySelector('#parameters');
  if (!form) return;
  const element = id => root.querySelector(`#${id}`);
  const set = (id, value) => { element(id).textContent = value; };
  function update() {
    const data = Object.fromEntries(['orders', 'minutes', 'hourly', 'allocation'].map(id => [id, Number(element(id).value)]));
    const result = calculate(data);
    for (const id of Object.keys(data)) {
      const slider = element(id);
      slider.style.setProperty('--progress', `${(data[id] - Number(slider.min)) / (Number(slider.max) - Number(slider.min)) * 100}%`);
    }
    element('orders-value').innerHTML = `${integer.format(data.orders)} <small>单</small>`;
    element('minutes-value').innerHTML = `${data.minutes} <small>分钟</small>`;
    element('hourly-value').innerHTML = `¥${data.hourly} <small>/ 小时</small>`;
    element('allocation-value').innerHTML = `${data.allocation}<small>%</small>`;
    element('orders').setAttribute('aria-valuetext', `${data.orders} 单`);
    element('minutes').setAttribute('aria-valuetext', `${data.minutes} 分钟`);
    element('hourly').setAttribute('aria-valuetext', `每小时 ${data.hourly} 元`);
    element('allocation').setAttribute('aria-valuetext', `${data.allocation}%`);
    set('total-hours', number.format(result.hours));
    set('total-value', number.format(result.value));
    set('reward-value', number.format(result.reward));
    set('remaining-value', number.format(result.remaining));
    set('time-detail', `${integer.format(data.orders)} 单 × ${data.minutes} 分钟 ÷ 60 = ${compact.format(result.hours)} 小时`);
    set('value-detail', `${compact.format(result.hours)} 小时 × ¥${data.hourly}/小时 = ¥${compact.format(result.value)}`);
    set('reward-detail', `¥${compact.format(result.value)} × ${data.allocation}% = ¥${compact.format(result.reward)}`);
    set('remaining-detail', `¥${compact.format(result.value)} − ¥${compact.format(result.reward)} = ¥${compact.format(result.remaining)}`);
    set('allocation-total', `¥${number.format(result.value)}`);
    set('reward-percent', `${data.allocation}%`);
    set('remaining-percent', `${100 - data.allocation}%`);
    element('reward-bar').style.width = `${data.allocation}%`;
    element('remaining-bar').style.width = `${100 - data.allocation}%`;
    element('allocation-bar').setAttribute('aria-label', `骑手贡献奖励占${data.allocation}%，平台剩余理论收益占${100 - data.allocation}%`);
    set('impact', `一条经验被复用 ${integer.format(data.orders)} 次，可累计节省 ${integer.format(data.orders * data.minutes)} 分钟非驾驶时间。`);
  }
  form.addEventListener('input', update);
  form.addEventListener('reset', () => setTimeout(update, 0));
  update();
}

if (typeof document !== 'undefined') initializeSimulator();
