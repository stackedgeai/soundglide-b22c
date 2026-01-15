import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { View } from 'react-native';
import { Badge, Text, makeStyles } from '@rneui/themed';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import GlobalContext from 'contexts/GlobalContext';
import { sharedStyles } from 'utils/SharedStyles';
import { CachedImage } from '@georstat/react-native-image-cache';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { useIsFocused } from '@react-navigation/native';
import { getCompany } from 'api/company';
import { getUserData } from 'api/auth';
import { getBusiness } from 'api/firebase';
import { getChatSeen } from 'api/chat';
import UserAvatar from 'components/UserAvatar';
import moment from 'moment';

export default function ChatListItem({navigation, group_chat})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const focused = useIsFocused();
    const globals = useContext(GlobalContext);
    
    // the customer that's chatting to this business
    // useful if this profile is an employee type
    const [user, setUser] = useState(null);
    const [business, setBusiness] = useState(null);
    const [groupSeen, setGroupSeen] = useState(null);

    useEffect(() =>
    {
        if(focused && group_chat)
        {
            getChatSeen(group_chat?.group_id).then(out =>
            {
                if(out)
                    setGroupSeen(out);
            });
        }
    },
    [focused, group_chat]);

    useEffect(() =>
    {
        if(group_chat?.business_id)
        {
            getBusiness(group_chat?.business_id).then(data =>
            {
                if(data)
                    setBusiness(data);
            });
        }
        // the logged in user is an employee and this is chat is to customer
        if(globals.uid && group_chat && group_chat?.user_id !== globals.uid)
        {
            getUserData(group_chat?.user_id).then(async data =>
            {
                if(data)
                {
                    if(data?.type === "employee")
                    {
                        const company = await getCompany(data?.company);
                        setUser({...data, displayName: company?.name || data?.displayName});
                    }
                    else
                        setUser(data);
                }
            });
        }
    },
    [globals.uid]);

    return useMemo(() => (
        <TouchableOpacity
            onPress={() =>
            {
                navigation?.navigate("Chat", {
                    business: business,
                    group_chat: group_chat
                })
            }}
        >
            <Animated.View
                entering={FadeIn}
                exiting={FadeOut}
                style={styles.container}
            >
                {/* Check if we have user, business, or a custom chat to display an icon */}
                {(user || business || group_chat?.custom) ? (
                    user ? (
                        <View>
                            {/* Display user's photo if available, otherwise use a default avatar */}
                            {user?.photoURL ? (
                                <UserAvatar
                                    uri={user?.photoURL}
                                    name={user?.displayName}
                                    style={shared.mainAvatar}
                                />
                            ) : (
                                // Use a default avatar if the user's photo is missing
                                <UserAvatar
                                    name={user?.displayName}
                                    style={shared.mainAvatar}
                                />
                            )}
                            {/* Display the business icon if available (for chats with a specific business) */}
                            {business?.icon ? (
                                <CachedImage
                                    resizeMode='cover'
                                    borderRadius={100}
                                    source={business?.icon}
                                    style={shared.tinyAvatarBadge}
                                    placeholderStyle={{backgroundColor: 'transparent'}}
                                />
                            ) : null}
                        </View>
                    ) : (
                        /* Display the main icon for business or custom chats if available */
                        (group_chat?.custom || business?.icon) ? (
                            <CachedImage
                                resizeMode='cover'
                                borderRadius={100}
                                source={group_chat?.custom ? group_chat?.icon : business?.icon}
                                style={shared.mainAvatar}
                                placeholderStyle={{backgroundColor: 'transparent'}}
                            />
                        ) : (
                            // Use a default avatar if the business or custom chat icon is missing
                            <UserAvatar
                                name={group_chat?.custom ? group_chat?.name : business?.name}
                                style={shared.mainAvatar}
                            />
                        )
                    )
                ) : (
                    // Use a default avatar if there's no user, business, or custom chat information
                    <UserAvatar
                         name={group_chat?.name || business?.name || 'Unknown'}
                         style={shared.mainAvatar}
                    />
                )}
                <View style={styles.parentView}>
                    <View style={{width: wp(65), flexDirection: 'row'}}>
                        <Text
                            numberOfLines={1}
                            ellipsizeMode='tail'
                            style={styles.businessName}
                        >
                            {/* Display user's name and business name if both are available (for employee chats) */}
                            {
                                user && business
                                ? `${user?.displayName || 'Unknown'} - ` // Use 'Unknown' if user name is missing
                                : ''
                            }
                            {/* Display the chat name (custom or business) or 'Unknown Business' if missing */}
                            {
                                group_chat?.custom ? group_chat?.name : business?.name || 'Unknown Business'
                            }
                            {/* Indicate if it's a community chat */}
                            {
                                group_chat?.community_id && business
                                ?
                                ' - Community'
                                :
                                null
                            }
                        </Text>
                        {/* Display badge for unseen messages */}
                        {
                        Math.max(group_chat?.total_messages - groupSeen?.seen_msg_index, 0) > 0
                        ?
                        <Badge
                            badgeStyle={{borderWidth: 0}}
                            textStyle={{fontWeight: '600'}}
                            containerStyle={{marginHorizontal: 5}}
                            value={Math.max(group_chat?.total_messages - groupSeen?.seen_msg_index, 0)}
                        />
                        :
                        null
                        }
                    </View>
                    {/* Display the most recent message if available */}
                    {
                    (user || business || group_chat?.custom) && group_chat?.recent_text?.length > 0
                    ?   
                    <Text
                        numberOfLines={2}
                        ellipsizeMode='tail'
                        style={styles.recentText}
                    >
                        {group_chat?.recent_text}
                    </Text>
                    :
                    null /* Don't display anything if the recent message is missing */
                    }
                    {/* Display the time of the most recent message if chat info is available */}
                    {
                    user || business || group_chat?.custom
                    ?
                    <Text style={styles.uploadedTime}>
                        {
                        moment.utc(parseInt(group_chat?.recent_text_sent_at || '0'))
                        .local().startOf('seconds').fromNow()
                        }
                    </Text>
                    :
                    null /* Don't display time if chat info is missing */
                    }
                </View>
            </Animated.View>
        </TouchableOpacity>
    ),
    [user, business, group_chat, styles, navigation, globals.user]);
}

const useStyles = makeStyles(theme => ({
    container: {
        flex: 1,
        alignSelf: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        backgroundColor: theme.colors.background
    },
    parentView: {
        width: wp(70),
        alignItems: 'flex-start'
    },
    businessName: {
        fontSize: 15,
        fontWeight: '500'
    },
    recentText: {
        fontSize: 13,
        paddingVertical: 5,
        color: theme.colors.grey3
    },
    uploadedTime: {
        fontSize: 12,
        alignSelf: 'flex-end',
        color: theme.colors.grey3
    }
}));