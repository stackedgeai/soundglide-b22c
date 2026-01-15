import { initializeFirestore, doc, getDoc, collection, query, getDocs } from 'firebase/firestore';
import dynamicLinks from '@react-native-firebase/dynamic-links';
import analytics from '@react-native-firebase/analytics';
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";
import { initializeApp } from "@firebase/app";
import { DB } from "utils/global";
import { Linking, Platform } from 'react-native';

const firebaseConfig = {
  apiKey: "AIzaSyCAyIpUeMceliKvlJ1ohVb9kPEtw3sZ7Go",
  authDomain: "soundglide-41873.firebaseapp.com",
  databaseURL: "https://soundglide-41873-default-rtdb.firebaseio.com",
  projectId: "soundglide-41873",
  storageBucket: "soundglide-41873.appspot.com",
  messagingSenderId: "1073449544316",
  appId: "1:1073449544316:web:42e7d4802247827c0ab7f9",
  measurementId: "G-7G6JDZW9VV"
};

// Initialize Firebase
export const firebase = initializeApp(firebaseConfig);
export const database = getDatabase(firebase);
export const storage = getStorage(firebase);
export const firestore = initializeFirestore(firebase, {
  experimentalForceLongPolling: true
});

// pipelining get requests to prevent waiting on duplicate requests
export var getUserRequests = {};
export var getCompanyRequests = {};
export var getChatSeenRequests = {};

// storing last fetched timestamps for group chats
export var getMessageLastFetched = {};
// paginating group chat messages
export var messagesLastVisible = {};

// storing callbacks listening for real-time changes
export var group_listener_map = {};
export var chat_listener_map = {};

export var message_drafts = {};

// storing group chat info
export var business_chat_map = {};
export var group_chats = {};
export var group_seen = {};
export var messages = {};

// in-memory caches
export var businesses = {};
export var companies = {};
export var users = {};

async function buildInviteObject(title = "Soundglide: Just message us", id = null, isUser = false, icon = '')
{
  const imageUrl = icon || "https://firebasestorage.googleapis.com/v0/b/soundglide-41873.appspot.com/o/icon.png?alt=media&token=da8790d7-f2ce-43df-998e-13998e89e48a";
  const append_id = id ? `/?id=${id}` : '';
  const link = await dynamicLinks().buildShortLink({
    link: 'https://app.getsoundglide.com/download' + (isUser ? '/user' : '') + append_id,
    domainUriPrefix: 'https://app.getsoundglide.com',
    ios: {
      bundleId: "com.sound.glide",
      iPadBundleId: "com.sound.glide",
      appStoreId: "6476578092"
    },
    android: {packageName: "com.sound.glide"},
    navigation: {forcedRedirectEnabled: true},
    social: {
      title: title,
      imageUrl: imageUrl
    }
  }, dynamicLinks.ShortLinkType.SHORT);
  return {
    url: link,
    message: Platform.select({ios: title, android: title + link})
  };
}

export async function buildBusinessLink(business_id, business_name, icon)
{
  if(business_id && business_name)
  {
    const title = `Message ${business_name} on the Soundglide app!`
    return await buildInviteObject(title, business_id, false, icon);
  }
}

export async function buildUserInviteLink(user_id, display_name = '')
{
  if(user_id)
  {
    const name = !display_name?.trim() || display_name?.toLowerCase()?.trim() === 'user' ? 'me' : display_name;
    const title = `Message ${name} on the Soundglide app!`
    return await buildInviteObject(title, user_id, true);
  }
}

export async function buildCardLink(card_id, card_title, icon)
{
  if(card_id && card_title)
  {
    const title = `Register for ${card_title} on the Soundglide app!`
    return await buildInviteObject(title, card_id, false, icon);
  }
}

export async function getInitialLink(maxAttempts)
{
  return new Promise((resolve) =>
  {
    const getLink = async (attempt = 1) =>
    {
      try
      {
        link = await dynamicLinks().getInitialLink();
      }
      catch (e)
      {
        console.log(e);
      }

      try
      {
        if(!link)
        {
          const tmp = await Linking.getInitialURL();
          if(tmp)
          {
            const splitted = decodeURIComponent(tmp)?.split('deep_link_id=');
            if(splitted?.length === 2)
            {
              const deep_link = splitted[1]?.split('&lt=');
              if(deep_link?.length)
                link = {url: deep_link[0]};
            }
          }
        }
      }
      catch(e)
      {
        console.log(e);
      }

      if(link)
      {
        resolve(link);
      }
      else if(attempt <= maxAttempts)
      {
        setTimeout(() => getLink(attempt + 1), 500);
      }
      else
      {
        resolve(null);
      }
    };

    let link = null;
    getLink();
  });
}

export function onDynamicLink(onLinkHandle)
{
  dynamicLinks().onLink(link =>
  {
    if(onLinkHandle)
      onLinkHandle(link);
  });
}

export async function getBusinesses()
{
  const q = query(collection(firestore, DB.businesses));
  const snapshot = await getDocs(q);
  const data = snapshot?.docs?.map(doc => doc?.data());
  for(var i = 0; i < data?.length; i++)
  {
    if(data[i]?.id)
      businesses[data[i]?.id] = data[i];
  }
  return data;
}

export async function getBusiness(id)
{
  if(!id)
  {
    console.log("getBusiness: Invalid id provided.");
    return;
  }
  id = id.toString();
  if(businesses[id])
  {
    console.debug(`getBusiness: retrieving ${id} from cache`);
    return businesses[id];
  }
  const data = await getDoc(doc(firestore, DB.businesses, id));
  if(data?.exists())
  {
    businesses[id] = data.data();
    return data.data();
  }
  return null;
}

export function clearCache()
{
  deattachChatListeners();

  getMessageLastFetched = {};
  messagesLastVisible = {};
  chat_listener_map = {};
  // businesses = {};
  // companies = {};
  business_chat_map = {};
  group_chats = {};
  group_seen = {};
  messages = {};
  users = {};
}

export function deattachChatListener(key)
{
  if(key && chat_listener_map[key])
  {
    chat_listener_map[key]();
    delete chat_listener_map[key];
    chat_listener_map[key] = null;
  }
}

export function deattachChatListeners()
{
  for(let key in chat_listener_map)
  {
    deattachChatListener(key);
  }
}

export async function logScreen(name)
{
  if(name?.length)
  {
    await analytics().logScreenView({
      screen_name: name,
      screen_class: name,
    });
  }
}

export async function logEvent(event_name, data)
{
  await analytics().logEvent(event_name, data);
}