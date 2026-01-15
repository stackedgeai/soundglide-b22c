import { ref as refDB, update, get } from "firebase/database";
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants from "expo-constants";
import * as Device from 'expo-device';
import { getAuthUID } from 'api/auth';
import { database } from "api/firebase";
import { DB, isProdEnv } from "utils/global";

export const SERVER_URL = isProdEnv ? 'https://server.getsoundglide.com' : '';

if (Platform.OS === 'android')
{
  Notifications.setNotificationChannelAsync('default', {
    name: 'default',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FFFFFF',
  });
}

export async function registerForPushNotificationsAsync()
{
  var expoToken = '';
  if (Device.isDevice)
  {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted')
    {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus === 'denied')
    {
      return null;
    }
    expoToken = (await Notifications.getExpoPushTokenAsync({projectId: Constants.expoConfig.extra.eas.projectId}))?.data;
  }
  return expoToken;
}

export function notifyServerNotification(to, body, data)
{
  console.log("notifyServerNotification: sending notification to server");
  const jsonData = {
    to: to,
    body: body,
    data: data,
  };
  if(SERVER_URL?.length)
  {
    fetch(SERVER_URL + "/notify", {
      method: 'POST',
      body: JSON.stringify(jsonData),
      headers: {
        'Content-type': 'application/json; charset=UTF-8',
      },
    });
  }
}

// storing user's notification token inside realtime database
export async function setUserNotifToken(token)
{
  const id = getAuthUID();
  if(id?.length)
  {
    await update(refDB(database, `${DB.notif_token}/${id}`), {
      token: token || ''
    });
    console.log(`Saved user ${id} notification token: ${token}`);
  }
}

export async function getUserNotifToken(id)
{
  if(id?.length)
  {
    const snapshot =  await get(refDB(database, `${DB.notif_token}/${id}`));
    if (snapshot?.exists())
    {
      const val = snapshot?.val();
      return val?.token || '';
    }
  }
  return '';
}

export async function getCurrentUserNotifToken()
{
  return await getUserNotifToken(getAuthUID());
}
