import auth from '@react-native-firebase/auth';
import { firestore, getUserRequests, logEvent, users } from 'api/firebase';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { DB, DEFAULT_NAME, deleteCardDetails, merge } from 'utils/global';
import { deleteImage } from 'api/util';

GoogleSignin.configure({
  webClientId: '1073449544316-7qsrnon5u08i2134ti4e0ccgtprf2kk2.apps.googleusercontent.com',
  profileImageSize: 480
});

export function getCurrentAuthUser()
{
  return auth().currentUser;
}

export function getAuthUID()
{
  return getCurrentAuthUser()?.uid;
}

export async function googleSignIn()
{
  try
  {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const { idToken } = await GoogleSignin.signIn();
    const googleCredential = auth.GoogleAuthProvider.credential(idToken);
    const cred = await auth().signInWithCredential(googleCredential);
    if(cred?.user && cred?.user?.displayName === null)
    {
      return merge(cred?.user, {displayName: ''});
    }
    return cred?.user;
  }
  catch(err)
  {
    console.log(err?.code + " " + err?.message);
  }
}

export async function appleSignIn(token, nonce, name = '')
{
  if(!token)
  {
    console.log("appleSignIn: invalid token!");
    return;
  }
  try
  {
    const appleCredential = auth.AppleAuthProvider.credential(token, nonce);
    const cred = await auth().signInWithCredential(appleCredential);
    if(name?.length)
    {
      await cred?.user?.updateProfile({displayName: name});
    }
    if(cred?.user && cred?.user?.displayName === null)
    {
      return merge(cred?.user, {displayName: name});
    }
    return cred?.user;
  }
  catch(err)
  {
    console.log(err?.code + " " + err?.message);
  }
}

export async function emailSignIn(email, password)
{
  await logEvent('email_sign_in', {email: email.slice(0, 50)});
  const cred = await auth().signInWithEmailAndPassword(email, password);
  return cred?.user;
}

export async function emailCreate(name, email, password)
{
  if(!name?.length || !email?.length || !password?.length)
  {
    console.log("emailCreate: invalid credentials!");
    console.log(name, email, password);
    return;
  }
  const cred = await auth().createUserWithEmailAndPassword(email, password);
  if(!cred?.user?.uid)
  {
    return;
  }
  await cred?.user?.updateProfile({displayName: name});
  await logEvent('email_create_account', {name: name.slice(0, 50), email: email.slice(0, 50)});
  const combined = merge(cred?.user, {displayName: name});
  return combined;
}

export function subscribeToAuth(cb)
{
  return auth().onAuthStateChanged(cb);
}

export async function signOut()
{
  try
  {
    await auth().signOut();
    await logEvent('sign_out', {});
  }
  catch(e)
  {
    console.log('signOut:', e);
  }
}

export async function setUserData(data)
{
  if(!data?.uid)
  {
    console.log("setUserData: invalid user id");
    return;
  }
  const curr = await getUserData(data?.uid);
  const user_data = {
    id: data?.uid,
    uid: data?.uid,
    email: data?.email || '',
    displayName: curr?.displayName || data?.displayName || DEFAULT_NAME,
    emailVerified: data?.emailVerified || false,
    phoneNumber: data?.phoneNumber || '',
    photoURL: data?.photoURL || '',
    lastLoggedIn: Date.now(),
    created: curr?.created || Date.now(),
    // the below fields are set from the server during data upload
    type: curr?.type || "user",
    company: curr?.company || ""
  };
  users[user_data.id] = user_data;
  await setDoc(doc(collection(firestore, DB.users), data?.uid), user_data);
  return user_data;
}

export async function getUserData(uid)
{
  if(!uid)
  {
    console.log("getUserData: Invalid user id provided.");
    return null;
  }
  uid = uid.toString();

  if(getUserRequests[uid])
  {
    console.debug("getUserData: waiting for outstanding request for " + uid);
    return await getUserRequests[uid];
  }
  if(users[uid])
  {
    console.debug(`getUserData: retrieving ${uid} from cache`);
    return users[uid];
  }

  getUserRequests[uid] = new Promise((resolve, reject) =>
  {
    getDoc(doc(firestore, DB.users, uid)).then(data =>
    {
      if(data?.exists())
      {
        const out = data?.data();
        users[out?.id] = out;
        resolve(out);
      }
      else
      {
        resolve(null);
      }
    }).finally(() =>
    {
      delete getUserRequests[uid];
      getUserRequests[uid] = null;
    });
  });
  return await getUserRequests[uid];
}

async function getDataByField(db, name, field_name = "email")
{
  if(!name?.length)
    return null;
  name = name?.trim();
  const q = await query(
    collection(firestore, db),
    where(field_name, "==", name)
  );
  const snapshot = await getDocs(q);
  const out = snapshot?.docs?.map(doc => doc?.data());
  return out?.length ? out[0] : null;
}

export async function getUserByEmail(email)
{
  return await getDataByField(DB.users, email, "email");
}

// to delete a user account, firebase requires to reauthenticate first
export async function reauthenticate(password)
{
  if(!getAuthUID() || !password?.length)
  {
    console.log("Not authenticated");
    return;
  }
  try
  {
    const cred = auth.EmailAuthProvider.credential(getCurrentAuthUser().email, password);
    return await getCurrentAuthUser().reauthenticateWithCredential(cred);
  }
  catch(e)
  {
    console.log(e);
  }
  return null;
}

// Call reauthenticate(password) before calling this function
export async function deleteUser()
{
  const uid = getAuthUID();
  if(!uid?.length)
    return;
  try
  {
    await deleteCardDetails(uid);
    await deleteDoc(doc(firestore, DB.users, uid));
    await getCurrentAuthUser()?.delete();
    return true;
  }
  catch(e)
  {
    console.log("Failed to delete", e);
    return false;
  }
}

export async function getAllEmployees(company_id)
{
  const q = await query(
    collection(firestore, DB.users),
    where("company", "==", company_id)
  );
  const snapshot = await getDocs(q);
  const users = snapshot?.docs?.map(doc => doc?.data());
  return users || [];
}

export async function updateProfilePic(downloadUrl = '', reload = true)
{
  if(!getAuthUID())
  {
    console.log("updateProfilePic: not signed in");
    return;
  }
  var curr = await getUserData(getAuthUID());
  if(curr)
  {
    curr["photoURL"] = downloadUrl;
    await setUserData(curr);
    await getCurrentAuthUser()?.updateProfile({photoURL: downloadUrl});
    if(reload)
    {
      await getCurrentAuthUser()?.reload();
    }
    await logEvent('update_profile_pic', {user: getAuthUID()?.slice(0, 50)});
  }
}

export async function updateDisplayName(name = '', reload = true)
{
  if(!getAuthUID())
  {
    console.log("updateDisplayName: not signed in");
    return;
  }
  if(!name?.trim()?.length)
  {
    console.log("updateDisplayName: invalid name");
    return;
  }
  var curr = await getUserData(getAuthUID());
  if(curr)
  {
    curr["displayName"] = name;
    await setUserData(curr);
    await getCurrentAuthUser()?.updateProfile({displayName: name});
    if(reload)
    {
      await getCurrentAuthUser()?.reload();
    }
    await logEvent('update_display_name', {user: getAuthUID()?.slice(0, 50)});
  }
}

export async function deleteProfilePic()
{
  if(getCurrentAuthUser()?.photoURL?.length)
  {
    await deleteImage(getCurrentAuthUser()?.photoURL);
    await updateProfilePic();
    await logEvent('delete_profile_pic', {user: getAuthUID()?.slice(0, 50)});
  }
}
