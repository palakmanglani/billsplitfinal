import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  collection, addDoc, doc, updateDoc, arrayUnion,
  query, where, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* ---------- AUTH ---------- */
window.signup = async () => {
  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value;
  try { await createUserWithEmailAndPassword(auth, email, password); }
  catch (e) { alert(e.message); }
};

window.login = async () => {
  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value;
  try { await signInWithEmailAndPassword(auth, email, password); }
  catch (e) { alert(e.message); }
};

window.logout = () => signOut(auth);

let unsubscribe = null;

onAuthStateChanged(auth, (user) => {
  if (user) {
    document.getElementById("authBox").style.display = "none";
    document.getElementById("appBox").style.display = "block";
    loadEvents(user);
  } else {
    if (unsubscribe) unsubscribe();
    document.getElementById("authBox").style.display = "block";
    document.getElementById("appBox").style.display = "none";
  }
});

/* ---------- EVENTS ---------- */
window.addEvent = async () => {
  const name = document.getElementById("eventName").value.trim();
  if (!name) return;
  const user = auth.currentUser;
  await addDoc(collection(db, "events"), {
    name,
    ownerId: user.uid,
    memberEmails: [user.email.toLowerCase()],
    createdAt: serverTimestamp()
  });
  document.getElementById("eventName").value = "";
};

window.addPerson = async (eventId) => {
  const email = prompt("Enter person's email:");
  if (!email) return;
  await updateDoc(doc(db, "events", eventId), {
    memberEmails: arrayUnion(email.trim().toLowerCase())
  });
};

function loadEvents(user) {
  const q = query(
    collection(db, "events"),
    where("memberEmails", "array-contains", user.email.toLowerCase())
  );

  // Real-time: updates instantly on every device
  unsubscribe = onSnapshot(q, (snapshot) => {
    const list = document.getElementById("eventList");
    list.innerHTML = "";
    snapshot.forEach((d) => {
      const ev = d.data();
      const li = document.createElement("li");
      li.innerHTML = `
        <b>${ev.name}</b><br>
        People: ${ev.memberEmails.join(", ")}<br>
        <button onclick="addPerson('${d.id}')">Add person</button>
      `;
      list.appendChild(li);
    });
  });
}