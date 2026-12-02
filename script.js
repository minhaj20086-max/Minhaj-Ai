// LOGIN PAGE

function openDashboard(){
 document.getElementById("loginPage").style.display="none";
 document.getElementById("dashboard").style.display="block";
}

function logout(){
 auth.signOut()
 .then(()=>{
  document.getElementById("dashboard").style.display="none";
  document.getElementById("loginPage").style.display="block";
 })
 .catch(error=>alert(error.message));
}

function login(){
 const email=document.getElementById("email").value.trim();
 const password=document.getElementById("password").value;

 if(!email || !password){
  alert("Please enter email and password.");
  return;
 }

 auth.signInWithEmailAndPassword(email,password)
 .then(()=>openDashboard())
 .catch(error=>alert(error.message));
}

// DASHBOARD FEATURES

function showTab(tab){
 const content=document.getElementById("featureContent");

 const sections={
  memory:"<h3>Memory</h3><p>Your assistant memory section.</p>",
  skills:"<h3>Skills</h3><p>Your assistant skills section.</p>",
  character:"<h3>Character</h3><p>Customize your assistant character.</p>",
  settings:"<h3>Settings</h3><p>Assistant settings.</p>"
 };

 content.innerHTML=sections[tab] || "";
}

// CHAT

function sendMessage(){
 const input=document.getElementById("message");
 const chat=document.getElementById("chatBox");
 const message=input.value.trim();

 if(!message) return;

 const user=document.createElement("div");
 user.className="message user-message";
 user.textContent="You: "+message;
 chat.appendChild(user);

 const reply=document.createElement("div");
 reply.className="message ai-message";
 reply.textContent="AI response service will be connected next.";
 chat.appendChild(reply);

 input.value="";
 chat.scrollTop=chat.scrollHeight;
}

// VOICE

function startVoice(){
 const SpeechRecognition=
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

 if(!SpeechRecognition){
  alert("Voice recognition is not supported in this browser.");
  return;
 }

 const recognition=new SpeechRecognition();
 recognition.lang="en-US";

 recognition.onresult=function(event){
  document.getElementById("message").value=
   event.results[0][0].transcript;
 };

 recognition.start();
}

// NOTES

function saveNotes(){
 const notes=document.getElementById("notes").value;
 localStorage.setItem("minhajNotes",notes);
 alert("Notes saved!");
}

window.addEventListener("DOMContentLoaded",()=>{
 const notes=document.getElementById("notes");

 if(notes){
  notes.value=localStorage.getItem("minhajNotes") || "";
 }
});

// FIREBASE CONFIG

const firebaseConfig = {
 apiKey: "AIzaSyAKnndNXR1NbTbkr4KlmnbELbs_O0qacao",
 authDomain: "minhaj-ai-62195.firebaseapp.com",
 projectId: "minhaj-ai-62195",
 storageBucket: "minhaj-ai-62195.firebasestorage.app",
 messagingSenderId: "168277244114",
 appId: "1:168277244114:web:af20502a78e98cfc44950b"
};

firebase.initializeApp(firebaseConfig);

const auth=firebase.auth();

// GOOGLE LOGIN

function googleLogin(){
 const provider=new firebase.auth.GoogleAuthProvider();

 auth.signInWithRedirect(provider)
 .catch(error=>alert(error.message));
}

auth.getRedirectResult()
 .catch(error=>alert(error.message));

auth.onAuthStateChanged(user=>{
 if(user){
  openDashboard();
 }
});
