(() => {
 const auth=window.minhajFirebaseAuth;
 const authReady=window.minhajAuthReady||Promise.resolve();
 const $=id=>document.getElementById(id);
 if(!auth){$('message').textContent='Firebase সংযোগ পাওয়া যায়নি। পেজটি রিফ্রেশ করুন।';return;}
 let mode='login';
 const message=(text,ok=false)=>{$('message').textContent=text;$('message').classList.toggle('ok',ok);};
 const setMode=next=>{
  mode=next;
  $('loginTab').classList.toggle('active',mode==='login');
  $('signupTab').classList.toggle('active',mode==='signup');
  $('confirmWrap').classList.toggle('hidden',mode!=='signup');
  $('confirmPassword').required=mode==='signup';
  $('password').autocomplete=mode==='signup'?'new-password':'current-password';
  $('submitBtn').textContent=mode==='signup'?'অ্যাকাউন্ট তৈরি করুন':'লগ ইন';
  $('forgotBtn').classList.toggle('hidden',mode==='signup');
  message('');
 };
 $('loginTab').addEventListener('click',()=>setMode('login'));
 $('signupTab').addEventListener('click',()=>setMode('signup'));
 authReady.then(()=>auth.onAuthStateChanged(user=>{if(user) location.replace('index.html');})).catch(()=>message('নিরাপদ Login সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।'));
 $('authForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const email=$('email').value.trim(),password=$('password').value;
  $('submitBtn').disabled=true;message('একটু অপেক্ষা করুন…');
  try{
   await authReady;
   if(mode==='signup'){
    if(password!==$('confirmPassword').value) throw new Error('দুটি পাসওয়ার্ড এক নয়।');
    await auth.createUserWithEmailAndPassword(email,password);
   }else await auth.signInWithEmailAndPassword(email,password);
   message('সফল! MYRA Dashboard খুলছে…',true);
   location.replace('index.html');
  }catch(error){
   const errors={
    'auth/email-already-in-use':'এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে। লগ ইন করুন।',
    'auth/invalid-email':'সঠিক ইমেইল লিখুন।',
    'auth/weak-password':'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।',
    'auth/user-not-found':'এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।',
    'auth/wrong-password':'পাসওয়ার্ড সঠিক নয়।',
    'auth/invalid-credential':'ইমেইল বা পাসওয়ার্ড সঠিক নয়।',
    'auth/too-many-requests':'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
    'auth/operation-not-allowed':'Firebase Console-এ Email/Password provider চালু করুন।'
   };
   message(errors[error.code]||error.message||'লগ ইন করা যায়নি। আবার চেষ্টা করুন।');
  }finally{$('submitBtn').disabled=false;}
 });
 $('forgotBtn').addEventListener('click',async()=>{
  const email=$('email').value.trim();
  if(!email){message('আগে ইমেইল লিখুন, তারপর Forgot Password চাপুন।');$('email').focus();return;}
  try{await authReady;await auth.sendPasswordResetEmail(email);message('পাসওয়ার্ড রিসেট লিংক ইমেইলে পাঠানো হয়েছে।',true);}
  catch(error){message(error.code==='auth/user-not-found'?'এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি.':error.message);}
 });
})();