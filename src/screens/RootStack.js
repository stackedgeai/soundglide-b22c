import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import React, { useCallback, useContext } from 'react';
import { Badge, Button, Image, makeStyles, Text } from '@rneui/themed';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CachedImage } from '@georstat/react-native-image-cache';
import { PNG_BUBBLE, PNG_FILTER, PNG_GRID, SVG_BUBBLE, SVG_FILTER, SVG_GRID } from 'utils/global.js';
import { sharedStyles } from 'utils/SharedStyles.js';
import { SvgUri } from 'react-native-svg';
import { Platform, View } from 'react-native';
import GlobalContext from 'contexts/GlobalContext.js';
import FullScreenMap from 'screens/FullScreenMap.js';
import InviteScreen from 'screens/InviteScreen.js';
import UserAvatar from 'components/UserAvatar.js';
import RegisteredUsers from 'screens/RegisteredUsers.js';
import RegisterCard from 'screens/RegisterCard.js';
import CreateCard from 'screens/CreateCard.js';
import BottomTab from 'components/BottomTab.js';
import Cards from 'screens/Cards.js';
import Chat from 'screens/Chat.js';

const Stack = createNativeStackNavigator();

export default function RootStack({navigationRef})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const globals = useContext(GlobalContext);

    const header = useCallback(navigation =>
    (
      <View style={styles.headerStyle}>
        <View style={{flex: 1, justifyContent: 'flex-end'}}>
          <Text
            style={styles.headerTitle}
            onPress={() => navigation?.navigate('App', { screen: 'Home' })}
          >
            Soundglide
          </Text>
          <Text
            style={styles.subtitle}
            onPress={() => navigation?.navigate('App', { screen: 'Home' })}
          >
            Just message us
          </Text>
        </View>
        <View style={{flex: 0, flexDirection: 'row', alignItems: 'flex-end'}}>
          <Button
            size='sm'
            type='clear'
            radius={100}
            buttonStyle={{paddingVertical: 5, paddingHorizontal: 5}}
            onPress={() =>
            {
              if(globals.uid)
                navigation?.navigate("Profile");
              else
                globals.showLoginSheet();
            }}
            icon={() => (
                <UserAvatar
                  uri={globals.profilePic}
                  size={Platform.isPad ? 16 : 11}
                  name={globals.displayName}
                  style={styles.userIcon}
                />
              )
            }
          />
          <Button
            size='sm'
            type='clear'
            buttonStyle={{paddingVertical: 5, paddingHorizontal: 5}}
            onPress={() =>
            {
              if(globals.uid)
              {
                const route = navigationRef?.current?.getCurrentRoute();
                if(route?.name === "Friends")
                  globals.setChatDisplayAsList(curr => !curr);
                else
                  navigation?.navigate("Friends");
              }
              else
                globals.showLoginSheet();
            }}
            icon={
              <View>
                {
                Platform.OS === "android"
                ?
                <Image
                  resizeMode='contain'
                  style={{
                    width: styles.userIcon.width,
                    height: styles.userIcon.height
                  }}
                  placeholderStyle={{backgroundColor: 'transparent'}}
                  source={{
                    cache: 'force-cache',
                    uri: globals.chatDisplayAsList ? PNG_GRID : PNG_BUBBLE
                  }}
                />
                :
                <SvgUri
                  width={styles.userIcon.width}
                  height={styles.userIcon.height}
                  uri={globals.chatDisplayAsList ? SVG_GRID : SVG_BUBBLE}
                />
                }
                {
                globals.unseenGroupsCount > 0
                ?
                <Badge
                  status='success'
                  value={globals.unseenGroupsCount}
                  textStyle={{fontSize: 10, paddingHorizontal: 0}}
                  containerStyle={{position: 'absolute', top: -5, right: -5}}
                  badgeStyle={{borderWidth: 0, width: 15, height: 15, minWidth: 15}}
                />
                :
                null
                }
              </View>
            }
          />
          <Button
            size='sm'
            type='clear'
            buttonStyle={{paddingVertical: 5, paddingHorizontal: 5}}
            onPress={() => globals.showFilterSheet()}
            icon={
              Platform.OS === "android"
              ?
              <Image
                resizeMode='contain'
                style={{
                  width: styles.userIcon.width,
                  height: styles.userIcon.height
                }}
                placeholderStyle={{backgroundColor: 'transparent'}}
                source={{
                  cache: 'force-cache',
                  uri: PNG_FILTER
                }}
              />
              :
              <SvgUri
                uri={SVG_FILTER}
                width={styles.userIcon.width}
                height={styles.userIcon.height}
              />
            }
          />
        </View>
      </View>
    ),
    [globals.uid, styles]);

    return (
      <Stack.Navigator
        initialRouteName="App"
        screenOptions={({navigation}) => ({
          headerTitle: 'Soundglide',
          headerTitleStyle: styles.headerTitle,
          headerBackVisible: false,
          headerShadowVisible: false,
          headerBackTitleVisible: false,
          headerTitleAlign: 'left',
          animation: 'fade',
          header: () => header(navigation)
        })}
      >
        <Stack.Screen
          name="App"
          component={BottomTab}
          options={({navigation}) => ({
            gestureEnabled: false,
            headerRight: null,
            headerLeft: null,
            animation: 'none'
          })}
        />
        <Stack.Screen
          name="Chat"
          component={Chat}
        />
        <Stack.Screen
          name="Invite Friends"
          component={InviteScreen}
          options={() => ({
            header: () => {}
          })}
        />
        <Stack.Screen
          name="Track Location"
          component={FullScreenMap}
        />
        <Stack.Screen
          name="Cards"
          component={Cards}
          options={() => ({
            header: () => {}
          })}
        />
        <Stack.Screen
          name="My Promotions"
          component={Cards}
          options={() => ({
            header: () => {}
          })}
          initialParams={{my_cards: true, type: 'promotion'}}
        />
        <Stack.Screen
          name="My Events"
          component={Cards}
          options={() => ({
            header: () => {}
          })}
          initialParams={{my_cards: true, type: 'event'}}
        />
        <Stack.Screen
          name="Registered Users"
          component={RegisteredUsers}
          options={() => ({
            header: () => {}
          })}
        />
        <Stack.Screen
          name="Create Card"
          component={CreateCard}
          options={() => ({
            header: () => {}
          })}
        />
        <Stack.Screen
          name="Register Card"
          component={RegisterCard}
          options={() => ({
            header: () => {}
          })}
        />
      </Stack.Navigator>
    );
}

const useStyles = makeStyles(theme => ({
  headerStyle: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: wp(4),
    height: Math.min(hp(10), 85),
    backgroundColor: theme.colors.background
  },
  headerTitle: {
    fontSize: Platform.isPad ? 24 : 18,
    fontWeight: '700',
    alignSelf: 'flex-start',
    color: theme.colors.success
  },
  userIcon: {
    borderRadius: 100,
    width: Math.min(wp(6), 35),
    height: Math.min(wp(6), 35)
  },
  subtitle: {
    fontSize: Platform.isPad ? 12 : 8,
    alignSelf: 'flex-start'
  }
}));