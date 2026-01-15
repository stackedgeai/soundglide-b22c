import React, { useContext } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { PNG_COMMUNITY, PNG_COMMUNITY_GREY, PNG_HOME, PNG_HOME_GREY, PNG_MORE, PNG_MORE_GREY,
  SVG_COMMUNITY, SVG_COMMUNITY_GREY, SVG_HOME, SVG_HOME_GREY, SVG_MORE, SVG_MORE_GREY } from 'utils/global.js';
import GlobalContext from 'contexts/GlobalContext.js';
import { makeStyles, Icon, Image } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles.js';
import { SvgUri } from 'react-native-svg';
import { Platform, View } from 'react-native';
import Businesses from 'screens/Businesses.js';
import Friends from 'screens/Friends.js';
import Profile from 'screens/Profile.js';

const Tab = createBottomTabNavigator();

export default function BottomTab({navigation})
{
  const styles = useStyles();
  const shared = sharedStyles();
  const globals = useContext(GlobalContext);

  return (
    <View style={styles.container}>
      <Tab.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerShown: false,
          tabBarShowLabel: true,
          tabBarHideOnKeyboard: true,
          tabBarLabelStyle: styles.tabBarLabel,
          tabBarActiveTintColor: shared.primary.color,
          tabBarInactiveTintColor: styles.tabBarLabel.color
        }}
      >
        <Tab.Screen
          name="Home"
          component={Businesses}
          options={({ route }) => ({
            tabBarStyle: styles.tabBarStyle,
            tabBarIcon: ({ focused, color, size }) => (
              Platform.OS === "android"
              ?
              <Image
                resizeMode='contain'
                style={{
                  width: styles.icon.width,
                  height: styles.icon.height
                }}
                placeholderStyle={{backgroundColor: 'transparent'}}
                source={{
                  cache: 'force-cache',
                  uri: focused ? PNG_HOME : PNG_HOME_GREY
                }}
              />
              :
              <SvgUri
                width={styles.icon.width}
                height={styles.icon.height}
                uri={focused ? SVG_HOME : SVG_HOME_GREY}
              />
            )
          })}
        />
        <Tab.Screen
          name="Friends"
          component={Friends}
          options={({ route }) => ({
            tabBarLabel: "Chats",
            tabBarStyle: styles.tabBarStyle,
            tabBarIcon: ({ focused, color, size }) => (
              Platform.OS === "android"
              ?
              <Image
                resizeMode='contain'
                style={{
                  width: focused ? styles.icon.width + 3 : styles.icon.width,
                  height: focused ? styles.icon.height + 3 : styles.icon.height
                }}
                placeholderStyle={{backgroundColor: 'transparent'}}
                source={{
                  cache: 'force-cache',
                  uri: focused ? PNG_COMMUNITY : PNG_COMMUNITY_GREY
                }}
              />
              :
              <SvgUri
                width={focused ? styles.icon.width + 3 : styles.icon.width}
                height={focused ? styles.icon.height + 3 : styles.icon.height}
                uri={focused ? SVG_COMMUNITY : SVG_COMMUNITY_GREY}
              />
            )
          })}
        />
        <Tab.Screen
          name="Profile"
          component={Profile}
          options={({ route }) => ({
            tabBarStyle: styles.tabBarStyle,
            tabBarIcon: ({ focused, color, size }) => (
              Platform.OS === "android"
              ?
              <Image
                resizeMode='contain'
                style={{
                  width: styles.icon.width,
                  height: styles.icon.height
                }}
                placeholderStyle={{backgroundColor: 'transparent'}}
                source={{
                  cache: 'force-cache',
                  uri: focused ? PNG_MORE : PNG_MORE_GREY
                }}
              />
              :
              <SvgUri
                width={styles.icon.width}
                height={styles.icon.height}
                uri={focused ? SVG_MORE : SVG_MORE_GREY}
              />
            )
          })}
        />
      </Tab.Navigator>
    </View>
  );
}

const useStyles = makeStyles(theme => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  tabBarStyle: {
    borderRadius: 20,
    borderTopWidth: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    backgroundColor: Platform.select({
      android: theme.colors.list_item,
      default: theme.colors.background
    }),
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.25,
    shadowRadius: 11.95,

    elevation: 5
  },
  tabBarLabel: {
    color: theme.colors.grey2
  },
  icon: {
    width: 25,
    height: 25
  }
}));