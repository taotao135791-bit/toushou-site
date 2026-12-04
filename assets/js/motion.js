/* 投手官网 · 滚动进入与下载条
 * 只用 IntersectionObserver，不监听 scroll 事件。动效只改 transform 和 opacity。
 */
(function () {
  'use strict';

  var reveals = document.querySelectorAll('.reveal');
  var dock = document.getElementById('dock');

  function showAll() {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  if (!('IntersectionObserver' in window)) {
    showAll();
    if (dock) dock.classList.add('is-visible');
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

  reveals.forEach(function (el) { io.observe(el); });

  // 下载条：离开首屏后出现，滚到下载区时收起
  var hero = document.getElementById('top');
  var download = document.getElementById('download');
  if (!dock || !hero || !download) return;

  var pastHero = false;
  var inDownload = false;

  function sync() {
    dock.classList.toggle('is-visible', pastHero && !inDownload);
  }

  new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.target === hero) pastHero = !entry.isIntersecting;
      if (entry.target === download) inDownload = entry.isIntersecting;
    });
    sync();
  }, { threshold: 0 }).observe(hero);

  new IntersectionObserver(function (entries) {
    inDownload = entries[0].isIntersecting;
    sync();
  }, { threshold: 0 }).observe(download);
})();
