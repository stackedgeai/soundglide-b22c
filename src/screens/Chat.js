import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { ActivityIndicator, Alert, AppState, ImageBackground, Keyboard, KeyboardAvoidingView, Linking, Modal, Platform, Share, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, FadeOutUp, SlideInLeft, SlideInRight, SlideOutLeft, SlideOutRight } from 'react-native-reanimated';
import { Bubble, Composer, Day, GiftedChat, InputToolbar, MessageText, Send } from 'react-native-gifted-chat';
import { Button, Divider, Icon, Image, Text, makeStyles } from '@rneui/themed';
import { CacheManager, CachedImage } from '@georstat/react-native-image-cache';
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createCommunity, createGroup, embedUserDataOnMessages, getCachedMessages, getGroupByBusiness, getGroupByID, getMessages, listenForLocationOnGroup, listenForMessages, processIncomingMessage, seenChat, sendMessage, setLocationOnGroup } from 'api/chat';
import { CARD_INFO_HEADER, CHAT_BG, PNG_CARD, PNG_COMMUNITY, PNG_MENU, SVG_CARD, SVG_COMMUNITY, SVG_MENU, formatCardDetails } from 'utils/global';
import { buildBusinessLink, deattachChatListener, getBusiness } from 'api/firebase';
import { BottomSheetBackdrop, BottomSheetModal } from '@gorhom/bottom-sheet';
import ChatHeaderInstructions from 'components/Chat/ChatHeaderInstructions';
import { useUserSpeech } from 'contexts/UserSpeechContext';
import { TextInput } from 'react-native-gesture-handler';
import ImageViewer from 'react-native-image-zoom-viewer';
import { isAudioPermitted, isMenuTypeImg, isMenuTypePdf } from 'api/util';
import { useUserLocation } from 'contexts/UserLocationContext';
import { getAuthUID, getUserData } from 'api/auth';
import { useIsFocused } from '@react-navigation/native';
import Voice from '@react-native-voice/voice';
import { getCompany } from 'api/company';
import { message_drafts } from 'api/firebase';
import GlobalContext from 'contexts/GlobalContext';
import { sharedStyles } from 'utils/SharedStyles';
import ShareCardModal from 'components/Chat/ShareCardModal';
import PlaceOrderInfo from 'components/Chat/PlaceOrderInfo';
import { SvgUri } from 'react-native-svg';
import UserAvatar from 'components/UserAvatar';
import { v4 as uuidv4 } from 'uuid';
import Pdf from 'react-native-pdf';
import Minimap from 'components/Minimap';

const LOCATION_TYPE = "location";
const CARD_TYPE = "card";

export default function Chat({navigation, route})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const locationCtx = useUserLocation();
    const globals = useContext(GlobalContext);
    const pendingAutoResponse = useRef(false);
    const appState = useRef(AppState.currentState);

    const inputRef = useRef();
    const helperModalRef = useRef();
    const infoHelpModalRef = useRef();
    const userInputInit = useRef(true);

    // menu related hooks
    const [focusedImage, setFocusedImage] = useState('');
    const [focusedPdf, setFocusedPdf] = useState('');
    const [loadingMenu, setLoadingMenu] = useState(false);

    // there's message and price inputs, one is hidden when the other is focused
    const [isMsgInputFocused, setIsMsgInputFocused] = useState(false);
    const [isPriceInputFocused, setIsPriceInputFocused] = useState(false);

    // chat related hooks
    const [messages, setMessages] = useState([]);
    const [community, setCommunity] = useState(null);
    const [group, setGroup] = useState(route?.params?.group_chat);
    const [group_chat, setGroupChat] = useState(route?.params?.group_chat);
    const [business, setBusiness] = useState(route?.params?.business);
    const [incomingMessage, setIncomingMessage] = useState(null);
    const [lastVisible, setLastVisible] = useState(null);
    const [loading, setLoading] = useState(false);
    const [initialLoadComplete, setInitialLoadComplete] = useState(false);

    // the customer that's chatting to this business
    // useful if this profile is an employee type
    const [customer, setCustomer] = useState(null);

    // amount the business is requesting from the user
    const [total, setTotal] = useState('');

    const [location, setLocation] = useState(null);
    const [isTracking, setIsTracking] = useState(false);
    const [requestingPermission, setRequestingPermission] = useState(false);

    const isFocused = useIsFocused();
    const [userInput, setUserInput] = useState('');
    const [startedTalking, setStartedTalking] = useState(false);
    const { activeSpeech } = useUserSpeech();

    const updateUnseenChats = async () =>
    {
        if(group_chat)
        {
            await seenChat(group_chat?.id, group_chat?.total_messages || 0);
            await globals.updateUnseenCount();
        }
    }

    const fetchNext = (init = false) =>
    {
        if(!group_chat?.id)
        {
            console.log("Failed to fetch messages, invalid group id.");
            return;
        }
        if(loading)
        {
            console.log("Already fetching messages...");
            return;
        }

        // Skip if we're not in initial load and messages are already loaded
        if (!init && messages.length > 0 && messages[0]?.group_id === group_chat?.id) {
            console.log("Messages already loaded for this group");
            return;
        }

        setLoading(true);
        getMessages(group_chat?.id, init ? null : lastVisible, setLastVisible)
        .then(async msgs =>
        {
            if(msgs?.length)
            {
                const updated = await embedUserDataOnMessages(msgs);
                if (init) {
                    setMessages(updated || []);
                } else {
                    setMessages(prev => [...prev, ...(updated || [])]);
                }
            }
            else if(init)
            {
                setMessages([]);
            }
        }).finally(() => {
            setLoading(false);
            if (init) {
                setInitialLoadComplete(true);
            }
        });
    }

    useEffect(() =>
    {
        if(route?.params?.group_id)
        {
            getGroupByID(route?.params?.group_id).then(out =>
            {
                setGroup(out);
                setGroupChat(out);
                if(out?.business_id)
                {
                    getBusiness(out?.business_id).then(data =>
                    {
                        setBusiness(data);
                    });
                }
            });
        }
        return () => onPressStop();
    },
    []);

    useEffect(() =>
    {
        if(startedTalking && !isFocused)
            onPressStop();
    },
    [isFocused]);

    useEffect(() =>
    {
        var isMounted = true;
        if(isFocused && isMounted && activeSpeech?.length)
        {
            setUserInput(activeSpeech);
            if(inputRef?.current && !inputRef?.current?.isFocused())
            {
                inputRef.current.focus();
            }
        }
        return () => isMounted = false;
    },
    [activeSpeech]);

    useEffect(() =>
    {
        if(group_chat?.id && message_drafts[group_chat?.id]?.length)
            setUserInput(message_drafts[group_chat?.id]);
    }, [group_chat]);

    useEffect(() =>
    {
        if(group_chat?.id && userInput?.length)
            message_drafts[group_chat?.id] = userInput;
    },
    [userInput]);

    useEffect(() =>
    {
        if(group_chat?.id)
        {
            setIsTracking(locationCtx.activeGroups?.find(obj => obj?.id === group_chat?.id) ? true : false);
        }
    },
    [group_chat, locationCtx.activeGroups]);

    useEffect(() =>
    {
        if(location?.expired === false && !isTracking && group_chat?.id)
        {
            locationCtx.startTracking(group_chat?.id);
        }
    }, [location, isTracking]);

    useEffect(() =>
    {
        if(business?.id)
        {
            // get the existing community chat or create new one
            getGroupByID(business?.id).then(out =>
            {
                if(out)
                    setCommunity(out);
                else
                {
                    createCommunity(business?.id, business?.company, '').then(data =>
                    {
                        if(data)
                            setCommunity(data);
                    });
                }
            });
        }
    },
    [business, globals.uid]);

    useEffect(() =>
    {
        if(!group_chat)
        {
            return;
        }
        const delay = setTimeout(() =>
        {
            // the global groups array contains realtime group changes
            for(var i = 0; i < globals.groups?.length; i++)
            {
                if(globals.groups[i]?.id === group_chat?.id)
                {
                    console.log("Updating group: ", group_chat?.id);
                    setGroupChat(globals.groups[i]);
                }
                if(globals.groups[i]?.id === group?.id)
                {
                    setGroup(globals.groups[i]);
                }
                if(globals.groups[i]?.id === community?.id)
                {
                    setCommunity(globals.groups[i]);
                }
            }
        },
        200);
        return () => clearTimeout(delay);
    },
    [globals.groups]);

    useEffect(() =>
    {
        if(route?.params?.group_id)
        {
            getGroupByID(route?.params?.group_id).then(out =>
            {
                setGroup(out);
                setGroupChat(out);
                if(out?.business_id)
                {
                    getBusiness(out?.business_id).then(data =>
                    {
                        setBusiness(data);
                    });
                }
            });
        }
        return () => onPressStop();
    },
    []);

    // Add new useEffect for initial loading
    useEffect(() => {
        const loadInitialData = async () => {
            if (!group_chat?.id) return;
            
            // Load all chats at once
            const [companyChats, businessChats] = await Promise.all([
                // Load company-level chats
                getMessages(group_chat?.id, null, setLastVisible),
                // Load business-user chats if applicable
                business?.id ? getGroupByBusiness(business?.id) : null
            ]);

            if (companyChats?.length) {
                const updated = await embedUserDataOnMessages(companyChats);
                setMessages(updated || []);
            }

            // Set up message listener
            listenForMessages(group_chat?.id, setIncomingMessage);
        };

        loadInitialData();
    }, [group_chat?.id, business?.id]);

    // Remove the old useEffect that was causing the two-phase loading
    useEffect(() =>
    {
        if(!group_chat?.id)
        {
            setMessages([]);
            console.log("Cannot fetch messages, invalid group ID!");
            return;
        }

        // Only do initial load if not already completed
        if (!initialLoadComplete) {
            updateUnseenChats();
            fetchNext(true);
        }

        // Set up message listener
        const unsubscribe = listenForMessages(group_chat?.id, setIncomingMessage);

        const subscription = AppState.addEventListener("change", nextAppState =>
        {
            if(appState.current?.match(/inactive|background/) && nextAppState === "active")
            {
                updateUnseenChats();
            }
            else if(nextAppState === "background")
            {
                navigation.goBack();
            }
            appState.current = nextAppState;
        });

        return () =>
        {
            subscription.remove();
            unsubscribe();
            console.log("Deattaching chat listener...");
            updateUnseenChats();
        }
    },
    [group_chat?.id, initialLoadComplete]);

    // Remove the old useEffect that was causing duplicate loading
    useEffect(() =>
    {
        if(business?.id && !group_chat?.id)
        {
            getGroupByBusiness(business?.id).then(group =>
            {
                if(group)
                {
                    setGroup(group);
                    setGroupChat(group);
                }
            });    
        }
    },
    [group_chat, business, globals.uid]);

    useEffect(() =>
    {
        // the logged in user is an employee and this is a chat to a customer
        if(group_chat?.user_id && globals.uid && group_chat?.user_id !== globals.uid)
        {
            getUserData(group_chat?.user_id).then(async data =>
            {
                if(data)
                {
                    if(data?.type === "employee")
                    {
                        const company = await getCompany(data?.company);
                        setCustomer({...data, displayName: company?.name || data?.displayName});
                    }
                    else
                        setCustomer(data);
                }
            });
        }
        else
        {
            setCustomer(null);
        }
    },
    [group_chat, globals.uid]);

    useEffect(() =>
    {
        if(group_chat?.id)
        {
            listenForLocationOnGroup(group_chat?.id, data =>
            {
                // less than 30 minutes
                if(Date.now() - data?.timestamp <= 30 * 60 * 1000)
                    setLocation(data);
                else
                    setLocation(null);
            }, customer?.id);
        }
    },
    [group_chat, customer]);

    // only get notified by new message from other users
    useEffect(() =>
    {
        let isMounted = true;
        // if the message belongs to this chat
        if(isMounted && group_chat?.id && incomingMessage?.group_id === group_chat?.id)
        {
            processIncomingMessage(incomingMessage).then(processed =>
            {
                const found = messages?.find(obj => obj?._id === processed?._id);
                if(found)
                    setMessages(messages?.map(obj => obj?._id === processed?._id ? processed : obj));
                else
                    setMessages([processed, ...messages]);
            });
        }
        return () => { isMounted = false };
    },
    [incomingMessage]);

    const onPressMicrophone = () =>
    {
        if(!getAuthUID())
        {
            globals.alert("Authentication error", "Please sign in first");
            return;
        }
        Voice.isAvailable().then(out =>
        {
            isAudioPermitted().then(async res =>
            {
                if(Platform.OS === 'android')
                {
                    const services = await Voice.getSpeechRecognitionServices();
                    if(!services?.length)
                    {
                        Alert.alert(
                        "Error",
                        "Speech Recognition was not found",
                        [
                            {text: "Cancel", style: 'cancel'},
                            {text: "Ok", style: 'default', onPress: () => Linking.openSettings()}
                        ]);
                        return;
                    }
                }
                if(out && res)
                {
                    Voice.start('en-US');
                    Keyboard.dismiss();
                    setStartedTalking(true);
                }
                else
                {
                    Alert.alert(
                        "Permission denied",
                        "Microphone болон Speech Recognition зөвшөөрлүүдийг идэвхжүүлнэ үү.",
                        [
                            {text: "Cancel", style: 'cancel'},
                            {text: "Ok", style: 'default', onPress: () => Linking.openSettings()}
                        ]);
                }
            });
        });
    }

    const onPressStop = () =>
    {
        Voice.stop();
        setStartedTalking(false);
    }

    const onPressMenu = () =>
    {
        if(isMenuTypeImg(business?.menu))
        {
            setLoadingMenu(true);
            CacheManager.get(business?.menu)?.getPath().then(str =>
            {
                if(str?.length)
                    setFocusedImage(Platform.select({default: str, android: `file://${str}`}));
            })
            .finally(() => setLoadingMenu(false));
        }
        else if(isMenuTypePdf(business?.menu))
        {
            setFocusedPdf(business?.menu);
        }
    }

    const onPressRequestCard = () =>
    {
        const total_val = parseFloat(total || '0');
        if(total_val <= 0)
        {
            globals.alert("Error", "Invalid amount", "Enter a valid amount to charge the customer");
            return;
        }
        Keyboard.dismiss();
        setTotal(total_val?.toFixed(2));
        onSend([{
            _id: uuidv4(),
            text: `Requesting card details for payment of $${total_val?.toFixed(2)}`,
            createdAt: new Date(),
            user: {
                _id: getAuthUID(),
                name: globals.displayName
            },
            quickReplies: {
                type: 'radio',
                keepIt: true,
                values: [{ title: "Share Card", type: CARD_TYPE }]
            }
        }]);
    }

    const onPressShareLocation = async () =>
    {
        if(requestingPermission)
            return;
        if(!getAuthUID()?.length)
        {
            globals.alert("Error", "Authentication error", "Please sign in first");
            return;
        }
        if(isTracking)
        {
            const group_id = await onSend([{
                _id: uuidv4(),
                text: `Stopped sharing live location`,
                createdAt: new Date(),
                user: {
                    _id: getAuthUID(),
                    name: globals.displayName
                }
            }]);
            if(group_id)
                await locationCtx.stopTracking(group_id);
            return;
        }
        setRequestingPermission(true);
        const granted = await locationCtx.requestPermissions();
        setRequestingPermission(false);
        if(granted)
        {
            Keyboard.dismiss();
            const group_id = await onSend([{
                _id: uuidv4(),
                text: `Started sharing live location`,
                createdAt: new Date(),
                user: {
                    _id: getAuthUID(),
                    name: globals.displayName
                }
            }]);
            if(group_id)
                await locationCtx.startTracking(group_id);
        }
    }

    const onPressShare = cipher =>
    {
        onSend([{
            _id: uuidv4(),
            text: CARD_INFO_HEADER,
            createdAt: new Date(),
            user: {
                _id: getAuthUID(),
                name: globals.displayName
            },
            cipher: cipher
        }]);
    }

    const onPressInvite = async () =>
    {
        const obj = await buildBusinessLink(business?.id, business?.name, business?.icon);
        if(obj)
            await Share.share(obj);
    }

    const sendAutoResponse = () =>
    {
        if(pendingAutoResponse.current || group_chat?.custom)
            return;
        pendingAutoResponse.current = true;
        setTimeout(() =>
        {
            if(group_chat?.id && group_chat?.id !== community?.id)
            {
                const response_txt = business?.auto_response ||
                    'Please let us know what you would like to order & please give us up to 5 min to reply.';
                onSend([{
                    _id: uuidv4(),
                    text: response_txt,
                    createdAt: new Date(),
                    user: {
                        _id: uuidv4(),
                        name: business?.name || "Soundglide"
                    },
                }]);
            }
            pendingAutoResponse.current = false;
        },
        300);
    }

    const onSend = useCallback(async (messages = []) =>
    {
        if(!messages?.length)
            return;
        setUserInput('');
        onPressStop();
        const tmp = {...messages[0]};
        if(!tmp?.user?._id)
        {
            globals.alert("error", "Not logged in", "Please login first.");
            globals.showLoginSheet();
            return;
        }
        const text = tmp?.text?.trim() || '';
        if(text?.length)
        {
            formatCardDetails(messages[0]);
            setMessages(previousMessages => GiftedChat.append(previousMessages, messages));
            if(!group_chat?.id)
            {
                const group = await getGroupByBusiness(business?.id);
                if(group?.id)
                {
                    setGroup(group);
                    setGroupChat(group);
                    // if the customer is sending, then notify all employees
                    const notifyAllEmployees = tmp?.user?._id === group?.user_id ? business?.company : '';
                    sendMessage(tmp._id, tmp.createdAt, text, tmp.user,
                        group.id, notifyAllEmployees, tmp.quickReplies, tmp.cipher);
                    message_drafts[group.id] = '';
                    return group.id;
                }
                const new_group = await createGroup(business?.id, business?.company, text);
                if(new_group?.id)
                {
                    setGroup(new_group);
                    setGroupChat(new_group);
                    // if the customer is sending, then notify all employees
                    const notifyAllEmployees = tmp?.user?._id === new_group?.user_id ? business?.company : '';
                    sendMessage(tmp._id, tmp.createdAt, text, tmp.user,
                        new_group.id, notifyAllEmployees, tmp.quickReplies, tmp.cipher);
                    if(!globals.notifToken)
                    {
                        Alert.alert(
                            "Please give us some time to respond.",
                            "Please enable notifications, so you see our reply instantly.",
                            [
                                {
                                    text: "Not now",
                                    style: "destructive"
                                },
                                {
                                    text: "Enable",
                                    style: "cancel",
                                    onPress: () => Linking.openSettings()
                                }
                            ]
                        );
                    }
                    message_drafts[new_group.id] = '';
                    return new_group.id;
                }
            }
            else
            {
                // if the customer is sending, then notify all employees
                const notifyAllEmployees = tmp?.user?._id === group_chat?.user_id ? business?.company : '';
                sendMessage(tmp._id, tmp.createdAt, text, tmp.user,
                    group_chat.id, notifyAllEmployees, tmp.quickReplies, tmp.cipher);
                message_drafts[group_chat.id] = '';
                return group_chat.id;
            }
        }
    },
    [group_chat, business]);

    const isAccessoryVisible = () =>
    {
        // only company employees can request the users' card details
        return group_chat?.id !== community?.id
        && !isMsgInputFocused && business?.accepts_payment;
    }

    const canRequestCard = () =>
    {
        if(globals.type === "admin")
            return true;
        return business?.company && globals.user?.company === business?.company && globals.type === "employee";
    }

    const renderBackdrop = useCallback(props => (
        <BottomSheetBackdrop
            {...props}
            opacity={0.5}
            appearsOnIndex={0}
            disappearsOnIndex={-1}
        />
    ),
    []);

    const MenuViewer = useCallback(() => (
        <Modal
            animationType="slide"
            visible={focusedImage !== '' || focusedPdf !== ''}
        >
            {
            focusedImage !== ''
            ?
            <View style={{flex: 1, height: '100%', width: '100%'}}>
                <ImageViewer
                    index={0}
                    imageUrls={[{url: focusedImage}]}
                    enableSwipeDown={true}
                    enableImageZoom={true}
                    backgroundColor='#1c1c27'
                    onSwipeDown={() =>
                    {
                        setFocusedImage('');
                    }}
                />
                <Button
                    radius={100}
                    onPress={() => setFocusedImage('')}
                    containerStyle={{
                        top: 50,
                        left: 25,
                        position: 'absolute'
                    }}
                    icon={
                        <Icon
                            size={30}
                            color='white'
                            type='ionicon'
                            name='chevron-back'
                        />
                    }
                />
            </View>
            :
            <View style={{flex: 1, height: '100%', width: '100%'}}>
                <Pdf
                    style={{
                        width: '100%',
                        height: '100%'
                    }}
                    trustAllCerts={false}
                    source={{uri: focusedPdf, cache: true}}
                    renderActivityIndicator={progress => (
                        <View style={{width: wp(80), justifyContent: 'center', alignItems: 'center'}}>
                            <ActivityIndicator size='large' color={shared.success.color} />
                            <Text style={{fontSize: 28, fontWeight: '500', marginVertical: 15, color: shared.primary.color}}>
                                {(Number(progress) * 100).toFixed(0)} %
                            </Text>
                            <Text style={{fontSize: 18, fontWeight: '500', textAlign: 'center', lineHeight: 30}}>
                                The menu may take a minute or two to load the first time. Afterwards it will load instantly.
                            </Text>
                        </View>
                    )}
                />
                <Button
                    radius={100}
                    onPress={() => setFocusedPdf('')}
                    containerStyle={{
                        top: 50,
                        left: 25,
                        position: 'absolute'
                    }}
                    icon={
                        <Icon
                            size={30}
                            color='white'
                            type='ionicon'
                            name='chevron-back'
                        />
                    }
                />
            </View>
            }
        </Modal>
    ), [focusedPdf, focusedImage]);

    const renderAccessory = () => (
        isAccessoryVisible()
        ?
        <Animated.View
            style={styles.accessoryParent}
            entering={FadeInDown}
            exiting={FadeOutDown}
        >
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
                <Text style={{fontSize: 16, fontWeight: '500'}}>
                    Total: $
                </Text>
                <TextInput
                    maxLength={8}
                    value={total}
                    spellCheck={false}
                    autoCorrect={true}
                    placeholder='0.00'
                    keyboardType='decimal-pad'
                    cursorColor={shared.primary.color}
                    selectionColor={shared.primary.color}
                    placeholderTextColor={shared.grey2.color}
                    style={{fontSize: 16, marginHorizontal: 5}}
                    onChangeText={text => setTotal(text)}
                    onFocus={() => setIsPriceInputFocused(true)}
                    onBlur={() =>
                    {
                        setIsPriceInputFocused(false);
                        if(total?.length)
                            setTotal(parseFloat(total)?.toFixed(2));
                    }}
                />
            </View>
            <Button
                size='sm'
                radius={5}
                title={canRequestCard() ? "Request Card" : "Pay Now"}
                titleStyle={{fontSize: 14, fontWeight: '500'}}
                onPress={() =>
                {
                    if(canRequestCard())
                        onPressRequestCard();
                    else
                        globals.showCardSheet();
                }}
            />
        </Animated.View>
        :
        null
    );

    const renderDay = props => (
        <Day
            {...props}
            textStyle={{ color: shared.success.color }}
        />  
    );

    const renderSend = (props) => (
        <Send
            {...props}
            textStyle={styles.sendButtonText}
            containerStyle={{backgroundColor: 'transparent'}}
        >
            <Button
                type='clear'
                disabled={true}
                icon={
                    <Icon
                        type='ionicon'
                        name='paper-plane'
                        color={shared.success.color}
                    />
                }
            />
        </Send>
    );

    const renderComposer = (props) => (
        <Composer
            {...props}
            placeholder='Type a message'
            textInputAutoFocus={false}
            textInputStyle={styles.inputStyle}
            placeholderTextColor={shared.grey2.color}
            textInputProps={{
                ...props?.textInputProps,
                spellCheck: false,
                autoCorrect: true,
                cursorColor: shared.primary.color,
                selectionColor: shared.primary.color,
                onFocus: () => setIsMsgInputFocused(true),
                onBlur: () => setIsMsgInputFocused(false)
            }}
        />
    );

    const renderInputToolbar = props => (
        <InputToolbar
            {...props}
            textInputAutoFocus={false}
            primaryStyle={styles.toolbarPrimary}
            containerStyle={[
                styles.inputToolbar,
                isAccessoryVisible()
                ? {}
                : {
                    borderTopLeftRadius: 15,
                    borderTopRightRadius: 15
                }
            ]}
            accessoryStyle={
                isAccessoryVisible()
                ?
                styles.accessoryStyle
                :
                {height: 10}
            }
            renderAccessory={renderAccessory}
            renderSend={renderSend}
            renderComposer={renderComposer}
        />
    );

    const renderActions = useCallback(props => (
        <Button
            type="clear"
            onPress={() => startedTalking ? onPressStop() : onPressMicrophone()}
            containerStyle={{alignSelf: 'center', width: 45}}
            buttonStyle={{paddingLeft: 0, paddingRight: 0}}
            icon={{
                size: 22,
                type: 'font-awesome',
                color: shared.success.color,
                name: startedTalking ? 'pause-circle' : 'microphone',
            }}
        />
    ), [startedTalking, styles]);

    const renderBubble = useCallback(props =>
    {
        return (
            <Animated.View
                entering={
                    props?.position === "left"
                    ? SlideInLeft.duration(300)
                    : SlideInRight.duration(300)
                }
                exiting={
                    props?.position === "left"
                    ? SlideOutLeft.duration(300)
                    : SlideOutRight.duration(300)
                }
            >
                <Bubble
                    {...props}
                    usernameStyle={{
                        fontSize: 14,
                        color: shared.grey2.color
                    }}
                    textStyle={{
                        left: styles.leftBubbleText,
                        right: styles.rightBubbleText
                    }}
                    wrapperStyle={{
                        left: styles.leftButtonContainer,
                        right: styles.rightBubbleContainer
                    }}
                />
            </Animated.View>
        );
    }, []);

    const renderMessageText = useCallback(props =>
    {
        return (
            <View>
                {
                props?.position === 'left'
                ?
                <Text
                    style={[
                        shared.success,
                        {
                            fontSize: 12,
                            fontWeight: '600',
                            marginHorizontal: 10
                        }
                    ]}
                >
                    {props?.currentMessage?.user?.name}
                </Text>
                :
                null
                }
                <MessageText
                    {...props}
                />
            </View>
        );
    }, []);

    const CommunityButton = () => (
        globals.user?.company !== business?.company && !group_chat?.custom
        ?
        <Button
            type='clear'
            loading={loading}
            disabled={loading}
            containerStyle={styles.chatHeaderButton}
            buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
            onPress={() =>
            {
                Keyboard.dismiss();
                setGroupChat(curr => curr?.id === group?.id ? community : group);
            }}
            icon={
                Platform.OS === "android"
                ?
                <Image
                    resizeMode='contain'
                    style={{width: 25, height: 25}}
                    source={{uri: PNG_COMMUNITY, cache: 'force-cache'}}
                    placeholderStyle={{backgroundColor: 'transparent'}}
                />
                :
                <SvgUri
                    width={25}
                    height={25}
                    uri={SVG_COMMUNITY}
                />
            }
        />
        : null
    );

    const MenuButton = () => (
        business?.menu?.length && business?.menu?.trim()?.length
        ?
        <Button
            type='clear'
            loading={loadingMenu}
            disabled={loadingMenu}
            containerStyle={styles.chatHeaderButton}
            buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
            onPress={onPressMenu}
            icon={
                Platform.OS === "android"
                ?
                <Image
                    resizeMode='contain'
                    style={{width: 25, height: 25}}
                    source={{uri: PNG_MENU, cache: 'force-cache'}}
                    placeholderStyle={{backgroundColor: 'transparent'}}
                />
                :
                <SvgUri
                    width={25}
                    height={25}
                    uri={SVG_MENU}
                />
            }
        />
        : null
    );

    const CardButton = () => (
        !business?.id || group_chat?.custom ? null :
        <Button
            type='clear'
            containerStyle={styles.chatHeaderButton}
            buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
            onPress={() => navigation.navigate("Cards", {business_id: business?.id})}
            icon={
                Platform.OS === "android"
                ?
                <Image
                    resizeMode='contain'
                    style={{width: 25, height: 25}}
                    source={{uri: PNG_CARD, cache: 'force-cache'}}
                    placeholderStyle={{backgroundColor: 'transparent'}}
                />
                :
                <SvgUri
                    width={25}
                    height={25}
                    uri={SVG_CARD}
                />
            }
        />
    );

    const MoreButton = () => (
        business?.id
        ?
        <Button
            type='clear'
            containerStyle={styles.chatHeaderButton}
            buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
            onPress={() => helperModalRef?.current?.present()}
            icon={
                <Icon
                    type='ionicon'
                    name='ellipsis-vertical'
                    color={shared.primary.color}
                    iconStyle={{width: 25, height: 25}}
                />
            }
        />
        : null
    );

    return (
        <View style={styles.container}>
            <View style={styles.rowHeaderView}>
                <Button
                    type='clear'
                    onPress={() => navigation?.goBack()}
                    buttonStyle={{paddingHorizontal: 10}}
                    icon={
                        <Icon
                            size={30}
                            type='ionicon'
                            name='chevron-back'
                        />
                    }
                />
                {
                customer
                ?
                <View>
                    <UserAvatar
                        uri={customer?.photoURL}
                        name={customer?.displayName}
                        style={shared.mainAvatar}
                    />
                    <CachedImage
                        resizeMode='cover'
                        borderRadius={100}
                        source={business?.icon}
                        style={shared.tinyAvatarBadge}
                        placeholderStyle={{backgroundColor: 'transparent'}}
                        // onLoadEnd={() => setData(data)}
                    />
                </View>
                :
                <CachedImage
                    resizeMode='cover'
                    borderRadius={100}
                    source={group_chat?.custom ? group_chat?.icon : business?.icon}
                    style={shared.mainAvatar}
                    placeholderStyle={{backgroundColor: 'transparent'}}
                    onLoadEnd={() => setBusiness(business)} // hook update for re-render
                />
                }
                <View style={{flex: 1}}>
                    <Text style={styles.businessName} numberOfLines={3} ellipsizeMode='tail'>
                        {customer ? `${customer?.displayName} - ` : ''}
                        {group_chat?.custom ? group_chat?.name : business?.name}
                        {group_chat?.community_id && business ? ' - Community' : ''}
                    </Text>
                </View>
                {CommunityButton()}
                {MenuButton()}
                {CardButton()}
                {MoreButton()}
            </View>
            <Divider />
            <ImageBackground
                style={{flex: 1}}
                resizeMode="cover"
                tintColor='#00AA9F44'
                source={{uri: CHAT_BG, cache: 'force-cache'}}
            >
                <GiftedChat
                    text={userInput}
                    messages={messages}
                    scrollToBottom={true}
                    alwaysShowSend={true}
                    showUserAvatar={false}
                    textInputRef={inputRef}
                    renderUsernameOnMessage={false}
                    showAvatarForEveryMessage={true}
                    keyboardShouldPersistTaps='handled'
                    onSend={messages => onSend(messages)}
                    onInputTextChanged={txt => {
                        if(!userInputInit.current)
                            setUserInput(txt);
                        userInputInit.current = false;
                    }}
                    // dynamic padding depending on accessory and input states
                    messagesContainerStyle={{
                        paddingBottom: isAccessoryVisible() && !(isMsgInputFocused || isPriceInputFocused)
                        ? 55
                        : Platform.select({
                            ios: (isMsgInputFocused || isPriceInputFocused) ? 0 : 20,
                            android: isPriceInputFocused ? 55 : 20
                        })
                    }}
                    textInputProps={{
                        spellCheck: false,
                        autoCorrect: true,
                        onFocus: () => setIsMsgInputFocused(true),
                        onBlur: () => setIsMsgInputFocused(false)
                    }}
                    // any padding, including the bottom tab height, should be accounted here
                    bottomOffset={Platform.select({
                        ios: isAccessoryVisible() ? 20 : 0,
                        android: 0
                    })}
                    user={{
                        _id: globals.uid,
                        name: globals.displayName,
                        // avatar: globals.profilePic
                    }}
                    renderFooter={() =>
                    (
                        location && !location?.expired
                        ?
                        <Animated.View
                            key={isTracking}
                            style={styles.locationWrapper(customer?.id ? 'flex-start' : 'flex-end')}
                            entering={customer?.id ? SlideInLeft.duration(300) : SlideInRight.duration(300)}
                            exiting={customer?.id ? SlideOutLeft.duration(300) : SlideOutRight.duration(300)}
                        >
                            <Minimap
                                width={wp(60)}
                                height={hp(20)}
                                location={location}
                                navigation={navigation}
                                group_id={group_chat?.id}
                                // id={props?.currentMessage?._id}
                            />
                        </Animated.View>
                        :
                        null
                    )}
                    renderChatFooter={() =>
                    {
                        return (
                            group_chat?.id !== community?.id &&
                            !isMsgInputFocused && !customer?.id &&
                            business?.name?.toLowerCase()?.includes("paradocs")
                            ?
                            <Animated.View
                                key={isAccessoryVisible()}
                                entering={FadeInDown}
                                exiting={FadeOutDown}
                            >
                                <Button
                                    size='lg'
                                    radius={10}
                                    loading={requestingPermission}
                                    title={isTracking ? "Stop Sharing" : "Share Location"}
                                    // title={location?.expired === false ? "Stop Sharing" : "Share Location"}
                                    titleStyle={{fontSize: 18, fontWeight: '500'}}
                                    buttonStyle={{alignSelf: 'stretch', marginHorizontal: 10, marginBottom: 5}}
                                    onPress={onPressShareLocation}
                                />
                            </Animated.View>
                            :
                            null
                        );
                    }}
                    renderAvatar={props => null}
                    renderLoadEarlier={useCallback(() => (
                        business?.accepts_payment
                        ?
                        <ChatHeaderInstructions />
                        :
                        null
                    ), [business])}
                    loadEarlier={true}
                    infiniteScroll={true}
                    onLoadEarlier={fetchNext}
                    isLoadingEarlier={loading}
                    quickReplyStyle={[shared.successBG, {borderWidth: 0}]}
                    quickReplyTextStyle={[shared.white, {fontWeight: '500'}]}
                    onQuickReply={() => globals.type === 'user' || globals.user?.company !== business?.company
                        ? globals.showCardSheet()
                        : globals.alert("Error", "Please wait", "Wait for the customer to provide their card details")
                    }
                    timeTextStyle={{
                        left: { color: shared.grey2.color },
                        right: { color: shared.grey2.color }
                    }}
                    renderDay={renderDay}
                    renderBubble={renderBubble}
                    renderActions={renderActions}
                    renderMessageText={renderMessageText}
                    renderInputToolbar={renderInputToolbar}
                />
                <View style={{height: 20, backgroundColor: shared.background.backgroundColor}} />
                {Platform.OS === 'android' && (
                    <KeyboardAvoidingView
                        behavior={Platform.select({ios: 'padding', android: null})}
                    />
                )}
            </ImageBackground>
            {MenuViewer()}
            <ShareCardModal onShare={onPressShare} />
            <BottomSheetModal
                index={0}
                ref={helperModalRef}
                snapPoints={['30%']}
                animateOnMount={true}
                enablePanDownToClose={true}
                backdropComponent={renderBackdrop}
                handleIndicatorStyle={shared.primaryBG}
            >
                <View style={{flex: 1, marginHorizontal: wp(5), marginVertical: 10}}>
                    <Button
                        radius={10}
                        title="Share this business"
                        buttonStyle={{height: 50}}
                        onPress={() =>
                        {
                            onPressInvite();
                            helperModalRef?.current?.close();
                        }}
                        icon={
                            <Icon
                                size={22}
                                type='ionicon'
                                name='share-social'
                                color={shared.white.color}
                                iconStyle={{marginRight: 10}}
                            />
                        }
                    />
                    <View style={{height: 10}} />
                    {
                    business?.accepts_payment
                    ?
                    <Button
                        radius={10}
                        title="How to place order"
                        buttonStyle={{height: 50}}
                        onPress={() =>
                        {
                            helperModalRef?.current?.close();
                            // wait for helper modal to finish closing
                            setTimeout(() =>
                            {
                                infoHelpModalRef?.current?.present();
                            }, 500);
                        }}
                        icon={
                            <Icon
                                size={22}
                                type='ionicon'
                                name='information-circle-outline'
                                color={shared.white.color}
                                iconStyle={{marginRight: 10}}
                            />
                        }
                    />
                    :
                    null
                    }
                </View>
            </BottomSheetModal>
            <BottomSheetModal
                index={0}
                ref={infoHelpModalRef}
                snapPoints={['60%']}
                animateOnMount={true}
                enablePanDownToClose={true}
                backdropComponent={renderBackdrop}
                handleIndicatorStyle={{display: 'none'}}
            >
                <PlaceOrderInfo onClose={() => infoHelpModalRef?.current?.close()} />
            </BottomSheetModal>
        </View>
    );
}

const useStyles = makeStyles(theme => ({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background
    },
    rowHeaderView: {
        width: wp(100),
        paddingVertical: wp(4),
        paddingHorizontal: wp(2),
        flexDirection: 'row',
        alignItems: 'center'
    },
    businessName: {
        fontSize: 16,
        fontWeight: '500',
        paddingHorizontal: 5
    },
    inputStyle: {
        fontSize: 15,
        marginLeft: 0,
        paddingTop: Platform.select({ios: 8, android: 0})
    },
    inputToolbar: {
        borderWidth: 0,
        borderRadius: 0,
        borderTopWidth: 0,
        backgroundColor: theme.colors.background,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.22,
        shadowRadius: 2.22,

        elevation: 3,
    },
    toolbarPrimary: {
        borderWidth: 1,
        borderRadius: 20,
        borderTopWidth: 1,
        marginBottom: 10,
        marginHorizontal: 15,
        borderColor: theme.colors.grey2
    },
    sendButtonText: {
        fontSize: 18,
        color: theme.colors.primary
    },
    rightBubbleContainer: {
        borderRadius: 10,
        paddingTop: 8,
        paddingBottom: 4,
        marginHorizontal: 6,
        backgroundColor: theme.colors.right_chat_item
    },
    leftButtonContainer: {
        borderRadius: 10,
        paddingTop: 8,
        paddingBottom: 4,
        backgroundColor: theme.colors.chat_item
    },
    rightBubbleText: {
        fontSize: 16,
        marginTop: 0,
        color: theme.colors.black
    },
    leftBubbleText: {
        fontSize: 16,
        color: theme.colors.black
    },
    chatHeaderButton: {
        flex: 0,
        width: 35,
        height: 35,
        alignItems: 'center',
        justifyContent: 'center'
    },
    accessoryStyle: {
        height: 45,
        borderTopWidth: 1,
        justifyContent: 'center',
        borderTopColor: theme.colors.primary,
        backgroundColor: theme.colors.background
    },
    accessoryParent: {
        marginHorizontal: 15,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    locationWrapper: (alignSelf = 'flex-end') => ({
        width: wp(60),
        height: hp(20),
        borderWidth: 2,
        borderRadius: 10,
        marginBottom: 10,
        marginHorizontal: 14,
        overflow: 'hidden',
        alignSelf: alignSelf,
        borderColor: theme.colors.primary
    })
}));