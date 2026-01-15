import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { Text } from '@rneui/themed';
import React, { useEffect, useState } from 'react';
import { sharedStyles } from 'utils/SharedStyles';
import { TouchableWithoutFeedback } from 'react-native-gesture-handler';
import { View } from 'react-native';
import UserAvatar from 'components/UserAvatar';
import { getAuthUID, getUserData } from 'api/auth';
import { DEFAULT_NAME } from 'utils/global';
import { CachedImage } from '@georstat/react-native-image-cache';
import { getBusiness } from 'api/firebase';
import { getCompany } from 'api/company';

export default function ChatHorizontalItem({group, navigation})
{
    const shared = sharedStyles();
    const [user, setUser] = useState(null);
    const [business, setBusiness] = useState(null);

    useEffect(() =>
    {
        if(!group?.user_id)
            return;
        getUserData(group?.user_id).then(async data =>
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
        getBusiness(group?.business_id).then((data) =>
        {
            setBusiness(data);
        });
    }, []);

    return (
        <TouchableWithoutFeedback onPress={() => group && business &&
            navigation?.navigate("Chat", {
                business: business,
                group_chat: group
            })
        }>
            <View style={{alignItems: 'center', paddingTop: hp(1), paddingBottom: hp(2)}}>
                {
                user?.id !== getAuthUID()
                ?
                <View style={{alignItems: 'center'}}>
                    <UserAvatar
                        uri={user?.photoURL}
                        name={user?.displayName}
                        style={[shared.mainAvatar, {marginRight: 0}]}
                    />
                    <CachedImage
                        resizeMode='cover'
                        borderRadius={100}
                        source={business?.icon}
                        style={shared.tinyAvatarBadge}
                        placeholderStyle={{backgroundColor: 'transparent'}}
                    />
                </View>
                :
                <CachedImage
                    resizeMode='cover'
                    borderRadius={100}
                    source={business?.icon}
                    style={[shared.mainAvatar, {marginRight: 0}]}
                    placeholderStyle={{backgroundColor: 'transparent'}}
                />
                }
                <Text
                    numberOfLines={2}
                    ellipsizeMode='tail'
                    style={{maxWidth: 80, textAlign: 'center', marginTop: 10, fontSize: 16}}
                >
                    {
                    user?.id === getAuthUID()
                    ? business?.name
                    : user?.displayName || DEFAULT_NAME
                    }
                </Text>
            </View>
        </TouchableWithoutFeedback>
    );
}