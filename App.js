import 'react-native-gesture-handler';
import 'react-native-get-random-values';
import GlobalContext from 'contexts/GlobalContext.js';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import messaging from '@react-native-firebase/messaging';
import { LoginSignupProvider } from 'contexts/LoginSignupContext.js';
import { registerForPushNotificationsAsync, setUserNotifToken, getCurrentUserNotifToken } from 'api/push_notifications';
import { DEFAULT_NAME, DEFAULT_TYPE, isEqualObjects, merge, setupEnv } from 'utils/global.js';
import DropdownAlert from 'react-native-dropdownalert';
import { clearCache } from 'api/firebase.js';
import React, { useState, useEffect, useRef } from 'react';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { signOut, subscribeToAuth, setUserData, getUserData, getCurrentAuthUser, getAuthUID } from 'api/auth.js';
import { ThemeProvider, createTheme } from '@rneui/themed';
import { getChatSeen, getCustomGroupChats, getMessages, listenForBusinessChats, listenForGroups, listenToGroup } from 'api/chat.js';
import { UserLocationProvider } from 'contexts/UserLocationContext.js';
import { SearchFilterProvider } from 'contexts/SearchFilterContext.js';
import { EditProfileProvider } from 'contexts/EditProfileContext.js';
import { UserSpeechProvider } from 'contexts/UserSpeechContext.js';
import { Keyboard } from 'react-native';
import Root from 'screens/Root.js';

setupEnv();

export default function App()
{
  const alertRef = useRef();
  const shareCardRef = useRef();
  const loginSheetRef = useRef();
  const filterSheetRef = useRef();
  const profileSheetRef = useRef();

  const [uid, setUID] = useState('');
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [type, setType] = useState(DEFAULT_TYPE);
  const [displayName, setDisplayName] = useState(DEFAULT_NAME);
  const [profilePic, setProfilePic] = useState('');
  const [notifToken, setNotifToken] = useState('');
  const [provider, setProvider] = useState('');

  const [loggingIn, setLoggingIn] = useState(false);

  const [groups, setGroups] = useState([]);
  const [groupChats, setGroupChats] = useState([]);
  const [unseenGroupsCount, setUnseenGroupsCount] = useState(0);
  const [chatDisplayAsList, setChatDisplayAsList] = useState(true);
  const [forceRefreshSearch, setForceRefreshSearch] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [incomingNotif, setIncomingNotif] = useState(null);
  const [hasUnseenNotifs, setHasUnseenNotifs] = useState(false);
  const [lastNotification, setLastNotification] = useState(null);
  const [lastNotificationEditedTime, setLastNotificationEditedTime] = useState(0);
  const [lastNotificationFetchedTime, setLastNotificationFetchedTime] = useState(0);

  // the user id that the below chat listeners use
  const listenerUID = useRef(uid);
  const groupChatListener = useRef(null);
  const businessChatListener = useRef(null);

  const [addedGroup, setAddedGroup] = useState(null);
  const [deletedGroup, setDeletedGroup] = useState(null);

  useEffect(() =>
  {
    // listen for authentication changes
    const authListener = subscribeToAuth(handleAuth);
    return () =>
    {
      authListener();
    }
  },
  []);

  useEffect(() =>
  {
    const delay = setTimeout(() =>
    {
      // handles both log ins and outs
      console.log("User data:", user);

      if(listenerUID.current === user?.uid
      && (!user?.displayName || user?.displayName === DEFAULT_NAME || user?.displayName === displayName))
      {
        console.log("Already authenticated as", listenerUID.current);
        return;
      }
      hideLoginSheet();
      setUID(user?.uid || '');
      setEmail(user?.email || '');
      setProfilePic(user?.photoURL || '');
      setProvider((user?.providerData?.length
        ? user?.providerData[0]?.providerId
        : user?.providerId) || ''
      );
      setDisplayName(user?.displayName || DEFAULT_NAME);

      // requesting notification permissions on iOS and Android
      registerNotifications();
      requestMessagingPermission();

      if(user)
      {
        // this way we can fetch user data that's not part of Firebase auth
        // like which company they're in, if their account is employee/user/admin
        setUserData(user).then(user_data =>
        {
          if(!user_data)
            return;
          // merging firebase auth and firestore data about the user
          const combined = merge(user_data, user);
          if(combined && !isEqualObjects(combined, user))
          {
            setUser(combined);
          }
          setEmail(user_data?.email || '');
          setType(user_data?.type || DEFAULT_TYPE);
          setProfilePic(user_data?.photoURL || '');
          if(combined?.displayName)
          {
            setDisplayName(combined?.displayName);
            getCurrentAuthUser()?.updateProfile({displayName: combined?.displayName});
          }
          else
            setDisplayName(DEFAULT_NAME);
        });
      }
    },
    150);
    return () => clearTimeout(delay);
  },
  [user]);

  useEffect(() =>
  {
    // if uid is null, then the user is signing out, so detach listeners
    if(uid !== listenerUID.current)
    {
      listenerUID.current = '';
      if(groupChatListener?.current)
      {
        groupChatListener?.current();
        groupChatListener.current = null;
      }
      if(businessChatListener?.current)
      {
        businessChatListener?.current();
        businessChatListener.current = null;
      }
      if(uid)
      {
        console.log(`Attaching listeners new: ${uid}, old: ${listenerUID.current || 'null'}`);
        listenerUID.current = uid;
        // users listening for data about group chats they're part of
        groupChatListener.current = listenForGroups(setAddedGroup, setDeletedGroup);
        // employees listening for data about group chats they're part of
        listenForBusinessChats(setAddedGroup, setDeletedGroup).then(listener =>
        {
          businessChatListener.current = listener;
        });
      }
    }
  },
  [uid]);

  useEffect(() =>
  {
    if(email?.length && email?.includes('@'))
    {
      getCustomGroupChats(email).then(customChats =>
      {
        for(var i = 0; i < customChats?.length; i++)
        {
          if(customChats[i]?.id)
            listenToGroup(customChats[i]?.id, setAddedGroup, setDeletedGroup);
        }
        appendGroups(customChats);
      });
    }
  },
  [email]);

  useEffect(() =>
  {
    if(!addedGroup?.id)
      return;
    const found = groups?.find(obj =>
      obj?.id && obj?.id === addedGroup?.id ||
      obj?.user_id === addedGroup?.user_id &&
      obj?.business_id === addedGroup?.business_id
    );
    if(found)
    {
      setGroups(groups =>
      {
        var all = groups?.map(obj =>
          obj && obj?.id === addedGroup?.id ? addedGroup : obj
        );
        all.sort((a, b) => b?.recent_text_sent_at - a?.recent_text_sent_at);
        return all;
      });
    }
    else
    {
      getUserData(addedGroup?.user_id).catch(e => console.log(e));
      appendGroups([addedGroup]);
    }
  },
  [addedGroup]);

  useEffect(() =>
  {
    if(deletedGroup?.id)
      setGroups(groups => groups?.filter(obj => obj?.id && obj?.id !== deletedGroup.id));
  },
  [deletedGroup]);

  useEffect(() =>
  {
    const delay = setTimeout(() =>
    {
      // prefetch most recent 5 chats
      for(var i = 0; i < Math.min(groups?.length, 5); i++)
      {
        if(groups[i]?.id)
          getMessages(groups[i]?.id, null, null);
      }
      updateUnseenCount();
    },
    500);
    return () => clearTimeout(delay);
  },
  [groups]);

  const appendGroups = (newGroups) =>
  {
    if(newGroups?.length)
    {
      setGroups(groups =>
      {
        const unique = [];
        for(var i = 0; i < newGroups?.length; i++)
        {
          const found = groups?.find(obj =>
            obj?.id && obj?.id === newGroups[i]?.id ||
            obj?.user_id === newGroups[i]?.user_id &&
            obj?.business_id === newGroups[i]?.business_id
          );
          if(!found)
            unique.push(newGroups[i]);
        }
        var all = [...unique, ...groups];
        all.sort((a, b) => b?.recent_text_sent_at - a?.recent_text_sent_at);
        return all;
      });
    }
  }

  const updateUnseenCount = async () =>
  {
    const promises = [];
    for(var i = 0; i < groups?.length; i++)
    {
      if(groups[i]?.id)
        promises.push(getChatSeen(groups[i]?.id));
    }
    const out = await Promise.all(promises);
    var total = 0;
    for(var i = 0; i < out?.length; i++)
    {
      if(out[i]?.group_id)
      {
        const group = groups?.find(obj => obj?.id === out[i]?.group_id);
        // user hasn't seen this group chat
        if(Math.max(group?.total_messages - out[i]?.seen_msg_index, 0) > 0)
          total += 1;
      }
    }
    setUnseenGroupsCount(total);
  }

  const handleAuth = cred =>
  {
    const tmp = JSON.parse(JSON.stringify(cred));
    if(tmp && tmp['refreshToken']?.length)
    {
      // got error saying refreshToken not supported on native SDK
      delete tmp['refreshToken'];
    }
    setUser(tmp);
  }

  useEffect(() =>
  {
    var appStateListener = null;
    // if permission denied, then start listening for changes
    if(notifToken === null)
    {
      appStateListener = AppState.addEventListener('change', event =>
      {
        if(notifToken === null && event === 'active')
          registerNotifications();
      });
    }
    else if(appStateListener)
    {
      appStateListener?.remove();
    }
  },
  [notifToken]);

  useEffect(() =>
  {
    if(!user)
      return;
    // update in DB if signed in user's notification token changed
    const delay = setTimeout(() =>
    {
      getCurrentUserNotifToken().then(token =>
      {
        if(token !== notifToken)
        {
          console.log("Sending request to update notif token to " + notifToken);
          setUserNotifToken(notifToken);
        }
      });
    },
    3000);
    return () => clearTimeout(delay);
  },
  [user, notifToken]);

  const registerNotifications = async () =>
  {
    try
    {
      const token = await registerForPushNotificationsAsync();
      console.log("Notification Token: " + token);
      setNotifToken(token);
    }
    catch(err)
    {
      setNotifToken(null);
      console.log("Error occurred during Expo token registration.");
      console.log(err);
    }
  }

  const requestMessagingPermission = async () =>
  {
    try
    {
      const authStatus = await messaging().requestPermission();
      if(authStatus)
      {
        messaging().onMessage(handleFCMMessage);
        messaging().setBackgroundMessageHandler(handleFCMMessage);
      }
    }
    catch(e)
    {
      console.log(e);
    }
  }

  const handleFCMMessage = async remoteMessage =>
  {
    console.log('Incoming Android Notification:', remoteMessage);
    const title = remoteMessage?.data?.title || remoteMessage?.notification?.title;
    const body = remoteMessage?.data?.message || remoteMessage?.notification?.body;
    if(body?.length)
    {
      await Notifications.scheduleNotificationAsync({
        content: {
          badge: 1,
          body: body,
          title: title || "Soundglide",
          priority: 'high'
      },
      trigger: {
        seconds: 1,
        channelId: 'default'
      }});
    }
  }

  const logOut = async () =>
  {
    setUID('');
    setEmail('');
    setUser(null);
    setProvider('');
    setNotifToken('');
    setProfilePic('');
    setGroups([]);
    setGroupChats([]);
    setType(DEFAULT_TYPE);
    setDisplayName(DEFAULT_NAME);
    setUnseenGroupsCount(0);

    setNotifications([]);
    setHasUnseenNotifs(false);
    setLastNotification(null);

    setLastNotificationEditedTime(0);
    setLastNotificationFetchedTime(0);

    setLoggingIn(false);

    clearCache();
    if(getAuthUID()?.length)
    {
      await setUserNotifToken('');
      await signOut();
    }
  }

  const showLoginSheet = () =>
  {
    Keyboard.dismiss();
    loginSheetRef?.current?.present();
  }

  const hideLoginSheet = () =>
  {
    Keyboard.dismiss();
    loginSheetRef?.current?.close();
  }

  const showFilterSheet = () =>
  {
    Keyboard.dismiss();
    filterSheetRef?.current?.present();
  }

  const hideFilterSheet = () =>
  {
    Keyboard.dismiss();
    filterSheetRef?.current?.close();
  }

  const showProfileSheet = () =>
  {
    Keyboard.dismiss();
    profileSheetRef?.current?.present();
  }

  const hideProfileSheet = () =>
  {
    Keyboard.dismiss();
    profileSheetRef?.current?.close();
  }

  const showCardSheet = () =>
  {
    Keyboard.dismiss();
    shareCardRef?.current?.present();
  }

  const hideCardSheet = () =>
  {
    // Keyboard.dismiss();
    shareCardRef?.current?.close();
  }

  const alert = (type, title, body) =>
  {
    alertRef?.current?.alertWithType(type, title, body);
  }

  const globals = {
    loginSheetRef: loginSheetRef,
    showLoginSheet: showLoginSheet,
    hideLoginSheet: hideLoginSheet,

    filterSheetRef: filterSheetRef,
    showFilterSheet: showFilterSheet,
    hideFilterSheet: hideFilterSheet,

    shareCardRef: shareCardRef,
    showCardSheet: showCardSheet,
    hideCardSheet: hideCardSheet,

    profileSheetRef: profileSheetRef,
    showProfileSheet: showProfileSheet,
    hideProfileSheet: hideProfileSheet,
    
    alert: alert,

    handleAuth: handleAuth,

    uid: uid,
    // setUID: setUID,

    type: type,
    // setType: setType,

    provider: provider,

    user: user,
    setUser: setUser,

    email: email,
    setEmail: setEmail,

    notifToken: notifToken,
    setNotifToken: setNotifToken,
    
    displayName: displayName,
    setDisplayName: setDisplayName,

    unseenGroupsCount: unseenGroupsCount,
    updateUnseenCount: updateUnseenCount,

    groups: groups,
    setGroups: setGroups,

    groupChats: groupChats,
    setGroupChats: setGroupChats,

    chatDisplayAsList: chatDisplayAsList,
    setChatDisplayAsList: setChatDisplayAsList,
    
    forceRefreshSearch: forceRefreshSearch,
    setForceRefreshSearch: setForceRefreshSearch,

    logOut: logOut,
    
    loggingIn: loggingIn,
    setLoggingIn: setLoggingIn,

    profilePic: profilePic,
    setProfilePic: setProfilePic,

    setIncomingNotif: setIncomingNotif,

    notifications: notifications,
    setNotifications: setNotifications,

    lastNotification: lastNotification,
    setLastNotification: setLastNotification,

    hasUnseenNotifs: hasUnseenNotifs,
    setHasUnseenNotifs: setHasUnseenNotifs,

    lastNotificationEditedTime: lastNotificationEditedTime,
    setLastNotificationEditedTime: setLastNotificationEditedTime,

    lastNotificationFetchedTime: lastNotificationFetchedTime,
    setLastNotificationFetchedTime: setLastNotificationFetchedTime,
  };

  return (
    <GlobalContext.Provider value={globals}>
      <ThemeProvider theme={theme}>
        <GestureHandlerRootView style={{flex: 1}}>
          <SafeAreaProvider>
            <BottomSheetModalProvider>
              <LoginSignupProvider>
                <SearchFilterProvider>
                  <EditProfileProvider>
                    <UserLocationProvider>
                      <UserSpeechProvider>
                        <Root />
                        <DropdownAlert
                          ref={alertRef}
                          updateStatusBar={false}
                          errorColor={theme.lightColors.primary}
                          successColor={theme.lightColors.success}
                          titleStyle={{fontSize: 14, color: 'white', fontWeight: '600', marginTop: 10}}
                          imageStyle={{display: 'none'}}
                        />
                      </UserSpeechProvider>
                    </UserLocationProvider>
                  </EditProfileProvider>
                </SearchFilterProvider>
              </LoginSignupProvider>
            </BottomSheetModalProvider>
          </SafeAreaProvider>
        </GestureHandlerRootView>
      </ThemeProvider>
    </GlobalContext.Provider>
  );
}

const theme = createTheme({
  lightColors: {
    primary: "#00AA9F",
    success: "#FF7300",
    background: "white",
    list_item: "#F4F9F9",
    chat_item: "#E4E4E4",
    right_chat_item: "#DAEFF0"
  },
  darkColors: {
    primary: "#00AA9F",
    success: "#FF7300",
    background: "white",
    list_item: "#F4F9F9",
    chat_item: "#E4E4E4",
    right_chat_item: "#DAEFF0"
  }
});