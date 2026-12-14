(() => {
 const auth=window.minhajFirebaseAuth;
 if(!auth)return;
 auth.onAuthStateChanged(user=>{
  if(!user){location.replace('login.html');return;}
  const top=document.querySelector('.top-status');
  if(top&&!document.getElementById('minhajLogout')){
   const button=document.createElement('button');
   button.id='minhajLogout';button.type='button';button.textContent='LOG OUT';
   button.style.cssText='margin-left:10px;padding:7px 11px;border:1px solid #398bd0;border-radius:7px;background:#0a2440;color:#d8f3ff;font:inherit;font-size:11px;cursor:pointer';
   button.addEventListener('click',async()=>{await auth.signOut();location.replace('login.html');});
   top.appendChild(button);
  }
 });
})();