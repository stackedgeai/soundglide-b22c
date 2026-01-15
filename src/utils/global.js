import AsyncStorage from '@react-native-async-storage/async-storage';
import { CacheManager } from '@georstat/react-native-image-cache';
import * as SplashScreen from 'expo-splash-screen';
import { Dirs } from 'react-native-file-access';
import { Input, Text } from '@rneui/themed';
import { Image, LogBox, TextInput } from 'react-native';
import SvgCommunityGrey from 'assets/svg_icons/community_grey.svg';
import PngCommunityGrey from 'assets/png_icons/community_grey.png';
import SvgCommunity from 'assets/svg_icons/community.svg';
import PngCommunity from 'assets/png_icons/community.png';
import SvgMoreGrey from 'assets/svg_icons/more_grey.svg';
import PngMoreGrey from 'assets/png_icons/more_grey.png';
import SvgHomeGrey from 'assets/svg_icons/home_grey.svg';
import PngHomeGrey from 'assets/png_icons/home_grey.png';
import SvgMore from 'assets/svg_icons/more.svg';
import PngMore from 'assets/png_icons/more.png';
import SvgHome from 'assets/svg_icons/home.svg';
import PngHome from 'assets/png_icons/home.png';
import SvgMenu from 'assets/svg_icons/menu.svg';
import PngMenu from 'assets/png_icons/menu.png';
import SvgFilter from 'assets/svg_icons/filter.svg';
import PngFilter from 'assets/png_icons/filter.png';
import SvgBubble from 'assets/svg_icons/bubble.svg';
import PngBubble from 'assets/png_icons/bubble.png';
import SvgGrid from 'assets/svg_icons/grid.svg';
import PngGrid from 'assets/png_icons/grid.png';
import SvgCard from 'assets/svg_icons/card.svg';
import PngCard from 'assets/png_icons/card.png';
import ChatBG from 'assets/chat_bg.png';
import Google from "assets/google.png";
import Mapbox from '@rnmapbox/maps';
import CryptoES from 'crypto-es';
import moment from 'moment';

export const DEFAULT_TYPE = "user";
export const DEFAULT_NAME = "User";
export const CARD_INFO_HEADER = "Order info to complete payment";
export const CHAT_BG = Image.resolveAssetSource(ChatBG).uri;
export const SVG_MENU = Image.resolveAssetSource(SvgMenu).uri;
export const PNG_MENU = Image.resolveAssetSource(PngMenu).uri;
export const SVG_GRID = Image.resolveAssetSource(SvgGrid).uri;
export const PNG_GRID = Image.resolveAssetSource(PngGrid).uri;
export const SVG_HOME = Image.resolveAssetSource(SvgHome).uri;
export const PNG_HOME = Image.resolveAssetSource(PngHome).uri;
export const SVG_MORE = Image.resolveAssetSource(SvgMore).uri;
export const PNG_MORE = Image.resolveAssetSource(PngMore).uri;
export const SVG_CARD = Image.resolveAssetSource(SvgCard).uri;
export const PNG_CARD = Image.resolveAssetSource(PngCard).uri;
export const SVG_FILTER = Image.resolveAssetSource(SvgFilter).uri;
export const PNG_FILTER = Image.resolveAssetSource(PngFilter).uri;
export const SVG_BUBBLE = Image.resolveAssetSource(SvgBubble).uri;
export const PNG_BUBBLE = Image.resolveAssetSource(PngBubble).uri;
export const SVG_HOME_GREY = Image.resolveAssetSource(SvgHomeGrey).uri;
export const PNG_HOME_GREY = Image.resolveAssetSource(PngHomeGrey).uri;
export const SVG_MORE_GREY = Image.resolveAssetSource(SvgMoreGrey).uri;
export const PNG_MORE_GREY = Image.resolveAssetSource(PngMoreGrey).uri;
export const SVG_COMMUNITY = Image.resolveAssetSource(SvgCommunity).uri;
export const PNG_COMMUNITY = Image.resolveAssetSource(PngCommunity).uri;
export const SVG_COMMUNITY_GREY = Image.resolveAssetSource(SvgCommunityGrey).uri;
export const PNG_COMMUNITY_GREY = Image.resolveAssetSource(PngCommunityGrey).uri;
export const GOOGLE_ICON = Image.resolveAssetSource(Google).uri;

// initialize libraries
export function setupEnv()
{
  LogBox.ignoreLogs(['Overriding']);

  Mapbox.setAccessToken('sk.eyJ1IjoiZHBvbGxhazIwMjAiLCJhIjoiY2x3ZDBvYnJkMThzbDJqcWt0bXZwY255NCJ9.fA4-7ZKS_OPm9xNOoMkKyA');

  Text.defaultProps = Text.defaultProps || {};
  Text.defaultProps.allowFontScaling = false;
  Input.defaultProps = Input.defaultProps || {};
  Input.defaultProps.allowFontScaling = false;
  TextInput.defaultProps = TextInput.defaultProps || {};
  TextInput.defaultProps.allowFontScaling = false;

  if(DB === DB_config.prod)
    console.debug = () => {};

  moment.updateLocale('en', {
    relativeTime: {
      future: 'in %s',
      past: '%s ago',
      s:  '1s',
      ss: '%ss',
      m:  '1m',
      mm: '%dm',
      h:  '1h',
      hh: '%dh',
      d:  '1d',
      dd: '%dd',
      M:  '1M',
      MM: '%dM',
      y:  '1Y',
      yy: '%dY'
    }
  });

  CacheManager.config = {
    baseDir: `${Dirs.CacheDir}/images_cache/`,
    blurRadius: 15,
    cacheLimit: 0,
    maxRetries: 3,
    retryDelay: 3000,
    sourceAnimationDuration: 500,
    thumbnailAnimationDuration: 500
  };
  
  SplashScreen.preventAutoHideAsync();
}

export async function getInstructionHideCount()
{
  try
  {
    const value = await AsyncStorage.getItem(`instruction_close_pressed_count`);
    return Number(value || '0') || 0;
  }
  catch(e)
  {
    console.log(e);
  }
}

export async function setInstructionHideCount(count = 1)
{
  try
  {
    await AsyncStorage.setItem(`instruction_close_pressed_count`, String(count));
  }
  catch(e)
  {
    console.log(e);
  }
}

export function encrypt(data, key)
{
  if(data && key)
    return CryptoES.AES.encrypt(data, key).toString(CryptoES.format.OpenSSL);
  return '';
}

export function decrypt(cipher, key)
{
  if(cipher && key)
    return CryptoES.AES.decrypt(cipher, key).toString(CryptoES.enc.Utf8);
  return '';
}

export function encryptCard(user_id, number, month, year, cvv, address, phoneNumber, pickup = false)
{
  if(!user_id)
    return null;
  return {
    pick_up: pickup,
    phone_number: encrypt(phoneNumber, user_id),
    user_id: encrypt(user_id, user_id),
    address: encrypt(address, user_id),
    number: encrypt(number, user_id),
    month: encrypt(month, user_id),
    year: encrypt(year, user_id),
    cvv: encrypt(cvv, user_id)
  };
}

export function decryptCard(cipher, key)
{
  if(!key || !cipher)
    return null;
  return {
    pick_up: cipher.pick_up || false,
    phone_number: decrypt(cipher.phone_number, key),
    user_id: decrypt(cipher.user_id, key),
    address: decrypt(cipher.address, key),
    number: decrypt(cipher.number, key),
    month: decrypt(cipher.month, key),
    year: decrypt(cipher.year, key),
    cvv: decrypt(cipher.cvv, key)
  };
}

// used for formatting the message containing card details
export function formatCardDetails(msg)
{
  if(msg?.cipher && msg?.text === CARD_INFO_HEADER)
  {
    const card = decryptCard(msg?.cipher, msg?.user?._id);
    msg.text = `${CARD_INFO_HEADER}\n\n\
Card Number: ${card?.number || ''}\n\
Expiration: ${card?.month || ''} / ${card?.year || ''}\n\
CVV: ${card?.cvv || ''}\n\n\
Phone Number: ${card?.phone_number || ''}\n\
${card?.pick_up ? 'In-store pick up: yes' : 'Delivery Address: ' + (card?.address || '')}`;
  }
}

export async function deleteCardDetails(user_id)
{
  if(!user_id)
    return;
  try
  {
    await AsyncStorage.removeItem(`card_${user_id}`);
  }
  catch (e)
  {
    console.log(e);
  }
}

export async function setCardDetails(user_id, number, expMonth, expYear, cvv, address, phoneNumber, pickup)
{
  if(!user_id)
    return;
  const data = encryptCard(user_id, number, expMonth, expYear, cvv, address, phoneNumber, pickup);
  try
  {
    await AsyncStorage.setItem(`card_${user_id}`, JSON.stringify(data));
  }
  catch (e)
  {
    console.log(e);
  }
  return data;
}

export async function getCardDetails(user_id)
{
  if(!user_id)
    return null;
  try
  {
    const value = await AsyncStorage.getItem(`card_${user_id}`);
    const cipher = value ? JSON.parse(value) : null;
    if(cipher)
      return decryptCard(cipher, user_id);
    return null;
  }
  catch (e)
  {
    console.log(e);
  }
  return null;
}

// for displaying default user avatars with their name initials
export function getTitle(name)
{
  const tmp = name?.split(' ');
  const first = tmp?.length >= 1 && tmp[0]?.length ? tmp[0][0] : '';
  const second = tmp?.length >= 2 && tmp[1]?.length ? tmp[1][0] : '';
  return first + second;
}

export function isEqualObjects(obj1, obj2)
{
  if(Object.keys(obj1)?.length !== Object.keys(obj2)?.length)
  {
    return false;
  }
  for(var key in obj1)
  {
    if(obj1[key] !== obj2[key])
      return false;
  }
  for(var key in obj2)
  {
    if(obj1[key] !== obj2[key])
      return false;
  }
  return true;
}

export function merge(obj1, obj2)
{
  // just traversing the objects won't work if one if Firebase auth object,
  // it will have _auth and _user fields, serializing to text ignores them
  var tmp1 = JSON.parse(JSON.stringify(obj1));
  var tmp2 = JSON.parse(JSON.stringify(obj2));
  if(!tmp1 || !tmp2)
  {
    console.warn("merge: one or both of the objects is null");
    return null;
  }
  // Firebase auth saying refreshToken isn't supported on native SDK, so remove it
  delete tmp1['refreshToken'];
  delete tmp2['refreshToken'];
  delete tmp1['_auth'];
  delete tmp2['_auth'];
  var combined = {};

  if(tmp1['displayName'] === DEFAULT_NAME)
    delete tmp1['displayName'];
  if(tmp2['displayName'] === DEFAULT_NAME)
    delete tmp2['displayName'];

  for(var key in tmp1)
  {
    if(tmp1[key] && typeof tmp1[key] !== 'function')
      combined[key] = tmp1[key];
  }
  for(var key in tmp2)
  {
    if(tmp2[key] && typeof tmp2[key] !== 'function')
      combined[key] = tmp2[key];
  }
  return combined;
}

const DB_config = {
  prod: {
    cards: "cards",
    users: "accounts",
    groups: "groups",
    seen_groups: "seen-groups",
    profile_pics: "profile-pics",
    messages: "messages",
    companies: "companies",
    businesses: "businesses",
    locations: "prod/locations",
    notif_token: "prod/notif_tokens"
  },
  test: {
    cards: "test-cards",
    users: "test-accounts",
    groups: "test-groups",
    seen_groups: "test-seen-groups",
    profile_pics: "test-profile-pics",
    messages: "test-messages",
    companies: "test-companies",
    businesses: "test-businesses",
    locations: "test/locations",
    notif_token: "test/notif_tokens"
  }
};

export const DB = DB_config.prod;
export const isProdEnv = DB === DB_config.prod;
