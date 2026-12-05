(function(){
const $=id=>document.getElementById(id);
function note(message){const el=$("githubStatus");if(el)el.textContent=message;}
async function refresh(){if(!window.minhajDesktop?.githubStatus)return;const r=await window.minhajDesktop.githubStatus();if(r.connected){note("সংযুক্ত: @"+r.user+" · "+r.repo+" · Default branch: "+r.defaultBranch);}else if(r.configured){note("Client ID সংরক্ষিত; GitHub অনুমোদন এখনো সম্পূর্ণ হয়নি। "+(r.error||""));}else note("প্রথমে GitHub OAuth App Client ID সংরক্ষণ করো।");}
$("saveGithubClientId")?.addEventListener("click",async()=>{const id=$("githubClientId").value.trim();const r=await window.minhajDesktop.saveGithubClientId(id);note(r.ok?"GitHub Client ID নিরাপদে সংরক্ষিত হয়েছে।":r.error);});
$("connectGithub")?.addEventListener("click",async()=>{const r=await window.minhajDesktop.githubStart();if(!r.ok){note(r.error);return;}const code=$("githubDeviceCode");code.hidden=false;code.textContent="GitHub-এ যাও: "+r.verificationUri+" · এই কোডটি লিখো: "+r.userCode+" · "+Math.floor(r.expiresIn/60)+" মিনিটের মধ্যে";$("verifyGithub").hidden=false;window.open(r.verificationUri,"_blank","noopener");note("GitHub-এ কোড অনুমোদন করে তারপর যাচাই বোতাম চাপো।");});
$("verifyGithub")?.addEventListener("click",async()=>{const r=await window.minhajDesktop.githubPoll();if(r.pending){note("এখনো অনুমোদন পাওয়া যায়নি। কিছুক্ষণ পর আবার যাচাই করো।");return;}if(r.connected){$("githubDeviceCode").hidden=true;$("verifyGithub").hidden=true;note("সংযুক্ত: @"+r.user+" · "+r.repo);}else note(r.error||"GitHub সংযোগ ব্যর্থ।");});
$("disconnectGithub")?.addEventListener("click",async()=>{await window.minhajDesktop.githubDisconnect();$("githubDeviceCode").hidden=true;$("verifyGithub").hidden=true;note("GitHub সংযোগ বিচ্ছিন্ন হয়েছে।");});
$("githubBuild")?.addEventListener("click",async()=>{const r=await window.minhajDesktop.githubRunBuild();note(r.ok?r.message:r.error);});
refresh();
})();