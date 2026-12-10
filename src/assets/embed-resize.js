(function () {
  function reportHeight() {
    parent.postMessage(
      {
        type: 'blog-embed-height',
        height: document.documentElement.scrollHeight,
      },
      '*'
    );
  }
  new ResizeObserver(reportHeight).observe(document.body);
  addEventListener('load', reportHeight);
})();
