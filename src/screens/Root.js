import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { NavigationContainer } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import RootStack from 'screens/RootStack.js';
import { AppState } from 'react-native';
import switchTheme from 'react-native-theme-switch-animation';
import React, { useContext, useEffect, useRef } from 'react';
import { makeStyles } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles.js';
import GlobalContext from 'contexts/GlobalContext.js';
import { getBusiness, getInitialLink, logScreen, onDynamicLink } from 'api/firebase.js';

export default function Root()
{
  const ref = useRef();
  const styles = useStyles();
  const shared = sharedStyles();
  const globals = useContext(GlobalContext);

  useEffect(() =>
  {
    Notifications.setBadgeCountAsync(0);
    Notifications.dismissAllNotificationsAsync();
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldSetBadge: true,
        shouldPlaySound: true,
        shouldShowAlert: true //ref?.current?.getCurrentRoute()?.name !== "Chat"
      }),
    });
    const notifListener = Notifications.addNotificationReceivedListener(handleNotification);
    const notifRecvListener = Notifications.addNotificationResponseReceivedListener(handleNotificationResponse);
    const appStateListener = AppState.addEventListener('change', event =>
    {
      if(event === 'active')
      {
        Notifications.setBadgeCountAsync(0);
        Notifications.dismissAllNotificationsAsync();
      }
    });

    return () =>
    {
      appStateListener?.remove();
      Notifications.removeNotificationSubscription(notifListener);
      Notifications.removeNotificationSubscription(notifRecvListener);
    }
  },
  []);

  const handleNotification = notification =>
  {
    console.log("Notification received:", notification?.request?.content);
  };

  const handleNotificationResponse = response =>
  {
    const data = response?.notification?.request?.content?.data;
    console.log("Notification response", data);
    if(data?.group_id)
    {
      ref?.current?.navigate("Chat", { group_id: data?.group_id });
    }
  };

  const handleLink = link =>
  {
    if(link?.url)
    {
      const splitted = link?.url?.split("?id=");
      console.log(splitted);
      if(splitted?.length === 2)
      {
        const id = splitted[1];
        getBusiness(id).then(out =>
        {
          if(out)
            ref?.current?.navigate("Chat", { business: out });
        });
      }
    }
  }

  useEffect(() =>
  {
    setTimeout(() =>
    {
      onDynamicLink(handleLink);
      getInitialLink(20).then(handleLink);
      switchTheme({
        switchThemeFunction: () => SplashScreen.hideAsync().catch(e => console.log(e)),
        animationConfig: null
      });
    },
    500);
  },
  []);

  return (
    <NavigationContainer
      ref={ref}
      onStateChange={async () =>
      {
        await logScreen(ref?.current?.getCurrentRoute()?.name);
      }}
    >
      <RootStack navigationRef={ref} />
      <StatusBar style="dark" />
    </NavigationContainer>
  );
}

const useStyles = makeStyles(theme => ({
}));