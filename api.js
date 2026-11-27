// Lets the apps talk to your Google Apps Script from this website, the same way they did inside Google.
(function(){
  var api = (window.APP_CONFIG || {})[window.APP_NAME];
  if (!api || (window.google && window.google.script)) return;
  window.HUB_API = api;
  var FNS = window.APP_FNS || [];
  function runner(){
    var ok = function(){}, fail = function(e){ console.error(e); };
    var o = { withSuccessHandler: function(f){ ok = f; return o; }, withFailureHandler: function(f){ fail = f; return o; } };
    FNS.forEach(function(name){
      o[name] = function(){
        var args = Array.prototype.slice.call(arguments);
        // text/plain keeps this a "simple" request, which Google allows from other websites.
        fetch(api, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: name, args: args }) })
          .then(function(r){ return r.json(); })
          .then(function(j){ if (j && j.ok) ok(j.result); else fail(new Error((j && j.error) || 'Something went wrong')); })
          .catch(function(){ fail(new Error('Could not reach your Google Sheet. Check your connection and try again.')); });
      };
    });
    return o;
  }
  window.google = { script: { get run(){ return runner(); } } };
})();
