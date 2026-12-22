const blockedList = `
<div class="lg:col-auto mb-4">
          <div id="topBlockedWrapper" class="hidden h-0 max-h-0 w-full">
              <div class="card-body border border-gray-500 rounded-md p-4">
                <h1 id="top_blocked_domains_text" class="font-bold text-xl font-jetbrains mb-2" data-i18n="top_blocked_domains_text">Top Blocked Domains :</h1>
                <div id="topBlocked" class="text-sm font-outfit space-y-1">
                </div>
              </div>
          </div>
        </div>
`;

const wrapperElement = `
        <div id="wrapper" class="w-full grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">

              <!-- DNS-over-TLS -->
              <div class="flex flex-col">
                <fieldset class="field border-1 rounded-md w-full h-full flex flex-col justify-center">
                  <legend id="dns_over_tls_text" class="text-lg ml-2" data-i18n="dns_over_tls_text">DNS-over-TLS</legend>
                  <button type="button" id="dotUrl" class="copy-url w-full text-left md:text-center text-2xl font-bold font-jetbrains px-2 rounded cursor-pointer hover:bg-base-200 transition-colors tooltip break-all" data-tip="Click to copy">dns.mininxd.tech</button>
                </fieldset>
              </div>

              <!-- DNS-over-HTTPS -->
              <div class="flex flex-col">
                <fieldset class="field border-1 rounded-md w-full h-full flex flex-col justify-center">
                  <legend id="dns_over_https_text" class="text-lg ml-2" data-i18n="dns_over_https_text">DNS-over-HTTPS</legend>
                  <button type="button" id="dohUrl" class="copy-url w-full text-left md:text-center font-jetbrains font-bold text-lg px-2 py-1 rounded cursor-pointer hover:bg-base-200 transition-colors tooltip tooltip-xs break-all" data-tip="Click to copy">https://dns.mininxd.tech</button>
                  <button type="button" id="familyDohUrl" class="copy-url w-full text-left md:text-center font-jetbrains font-bold text-md px-2 py-1 rounded cursor-pointer hover:bg-base-200 transition-colors tooltip tooltip-xs mb-1 break-all" data-tip="Click to copy">https://dns.mininxd.tech/family</button>
                </fieldset>
              </div>
          </div>
        </div>
`;

const app = document.getElementById("app");
if (app) {
  if (navigator.userAgent.includes("Mobile")) {
    app.innerHTML = blockedList + wrapperElement;
  } else {
    app.innerHTML = wrapperElement + blockedList;
  }
}
