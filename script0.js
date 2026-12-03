
  (function () {
    'use strict';
    var SESSION_KEY = 'siMADA_sessionToken';
    var LEGACY_SESSION_KEY = 'siMasDA_sessionToken';
    function currentToken() {
      try { return sessionStorage.getItem(SESSION_KEY) || sessionStorage.getItem(LEGACY_SESSION_KEY) || ''; } catch (_) { return ''; }
    }
    function createRunner(successHandler, failureHandler, userObject) {
      var runnerTarget = {};
      return new Proxy(runnerTarget, {
        get: function (_target, prop) {
          if (prop === 'withSuccessHandler') return function (fn) { return createRunner(typeof fn === 'function' ? fn : null, failureHandler, userObject); };
          if (prop === 'withFailureHandler') return function (fn) { return createRunner(successHandler, typeof fn === 'function' ? fn : null, userObject); };
          if (prop === 'withUserObject') return function (obj) { return createRunner(successHandler, failureHandler, obj); };
          if (prop === 'toString') return function () { return '[siMADA API Runner]'; };
          if (typeof prop !== 'string' || prop.charAt(0) === '_' || prop === 'then') return undefined;
          return function () {
            var args = Array.prototype.slice.call(arguments);
            var token = currentToken();
            if (!token && (prop === 'logoutSession' || prop === 'getSessionUser') && args.length) token = String(args[0] || '');
            fetch('/api/masda', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'same-origin',
              cache: 'no-store',
              body: JSON.stringify({ action: 'rpc', method: prop, args: args, sessionToken: token })
            }).then(function (response) {
              return response.text().then(function (raw) {
                var data;
                try { data = JSON.parse(raw); }
                catch (_) {
                  var preview = String(raw || '').replace(/\s+/g, ' ').slice(0, 180);
                  throw new Error('API siMADA mengembalikan respons non-JSON (HTTP ' + response.status + '). Periksa deployment Vercel pada /api/masda. ' + preview);
                }
                if (!response.ok) throw new Error((data && data.message) || ('Permintaan API gagal (HTTP ' + response.status + ').'));
                if (data && data.__masdaRpcError) throw new Error(data.message || 'Permintaan API gagal.');
                return data;
              });
            }).then(function (result) {
              if (successHandler) successHandler(result, userObject);
            }).catch(function (error) {
              if (failureHandler) failureHandler({ message: error && error.message ? error.message : String(error) }, userObject);
              else console.error('[siMADA API]', prop, error);
            });
          };
        }
      });
    }
    window.google = window.google || {};
    window.google.script = window.google.script || {};
    Object.defineProperty(window.google.script, 'run', { configurable: true, get: function () { return createRunner(null, null, null); } });
  })();
  