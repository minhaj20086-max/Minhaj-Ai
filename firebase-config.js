// Firebase web configuration for Minhaj AI. Client config is public by design;
// protect Firebase data with Authentication, Security Rules, and authorized domains.
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyAKnndNXR1NbTbkr4KlmnbELbs_O0qacao",
    authDomain: "minhaj-ai-62195.firebaseapp.com",
    projectId: "minhaj-ai-62195",
    storageBucket: "minhaj-ai-62195.firebasestorage.app",
    messagingSenderId: "168277244114",
    appId: "1:168277244114:web:f42008d510038e2044950b",
    measurementId: "G-88Z2X767EH"
  };
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  window.minhajFirebaseAuth = firebase.auth();
})();
