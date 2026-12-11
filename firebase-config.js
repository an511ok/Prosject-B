// Public Firebase Web App configuration; these values identify the project and are not secrets.
export const firebaseConfig = {
  apiKey: "AIzaSyCFZSy28l-7vAwUwFGPdTeaf7EbVdQmSgg",
  authDomain: "projectb-4807a.firebaseapp.com",
  projectId: "projectb-4807a",
  appId: "1:601505573985:web:8b7a33728bd6fc45a6ce20",
};

export const firebaseConfigured = Object.values(firebaseConfig).every((value) => typeof value === "string" && value.trim().length > 0);
