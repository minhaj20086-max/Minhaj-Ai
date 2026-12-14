// Firebase web configuration for Minhaj AI. This client config is not a password or private key.
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyAKnndNXR1NbTbkr4KlmnbELbs_O0qacao",
    authDomain: "minhaj-ai-62195.firebaseapp.com",
    projectId: "minhaj-ai-62195",
    storageBucket: "minhaj-ai-62195.firebasestorage.app",
    messagingSenderId: "168277244114",
    appId: "1:168277244114:web:af20502a78e98cfc44950b",
    measurementId: "G-E217SGYZWT"
  };
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  window.minhajFirebaseAuth = firebase.auth();
})();