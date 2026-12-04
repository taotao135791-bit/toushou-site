/* 投手官网 · 首屏柱子动画
 *
 * 给三颗球写入各自的飞行路径和升起高度，之后完全交给 CSS 动画循环。
 * 路径坐标相对 .pitch 容器，所以窗口尺寸变化时重新计算。
 * 不支持 offset-path 或用户关闭了动效时，柱子保持静止的完整形态。
 */
(function () {
  'use strict';

  var el = document.getElementById('pitch');
  if (!el) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var supported = window.CSS && CSS.supports && CSS.supports('offset-path', 'path("M0 0 L1 1")');
  if (reduce || !supported) return;

  var bars = el.querySelectorAll('.pitch__bar');
  var balls = el.querySelectorAll('.pitch__ball');
  var BALL = 20;

  function layout() {
    var startX = 0;
    var startY = el.clientHeight * 0.82;

    for (var i = 0; i < bars.length; i++) {
      var bar = bars[i];
      var endX = bar.offsetLeft + bar.offsetWidth / 2;
      var endY = bar.offsetTop + bar.offsetHeight;
      var ctrlX = (startX + endX) / 2;
      var ctrlY = Math.min(startY, endY) - el.clientHeight * 0.4;

      balls[i].style.offsetPath =
        'path("M' + startX + ' ' + startY + ' Q' + ctrlX + ' ' + ctrlY + ' ' + endX + ' ' + endY + '")';
      balls[i].style.setProperty('--lift', bar.offsetHeight + BALL / 2 + 'px');
    }
  }

  layout();
  el.classList.add('is-live');
  window.addEventListener('resize', layout);

  // 离开视口时暂停，回来时接着播
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      el.classList.toggle('is-paused', !entries[0].isIntersecting);
    }, { threshold: 0 }).observe(el);
  }
})();
