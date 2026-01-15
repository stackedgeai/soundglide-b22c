import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { Share, View } from 'react-native';
import { Button, makeStyles } from '@rneui/themed';
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { FlatList } from 'react-native-gesture-handler';
import { useScrollToTop } from '@react-navigation/native';
import GlobalContext from 'contexts/GlobalContext';
import { sharedStyles } from 'utils/SharedStyles';
import ChatGridItem, { ITEM_HEIGHT } from 'components/Chat/ChatGridItem';
import { useSearchFilter } from 'contexts/SearchFilterContext';
import { buildBusinessLink } from 'api/firebase';
import Animated, { SlideInLeft, SlideInRight } from 'react-native-reanimated';

export default function Businesses({navigation})
{
    const ref = useRef();
    const ref2 = useRef();
    const categoryRef = useRef();
    const styles = useStyles();
    const shared = sharedStyles();
    const globals = useContext(GlobalContext);
    const { businesses, categories, subcategories, selectedCategories, selectedSubcategory,
        onSelectCategory, onSelectSubcategory, clearCategories, isFiltered } = useSearchFilter();
    const [customChats, setCustomChats] = useState([]);

    useScrollToTop(ref);
    useScrollToTop(ref2);
    useScrollToTop(categoryRef);

    useEffect(() =>
    {
        const delay = setTimeout(() =>
        {
            setCustomChats(globals.groups?.filter(group => group?.custom) || []);
        }, 250);
        return () => clearTimeout(delay);
    },
    [globals.groups]);

    const getData = () =>
    {
        var data = businesses || [];
        if(customChats?.length <= 3)
            data = [...customChats, ...data];
        // to align left in an evenly-spaced row
        var out = data?.length % 3 ? [...data, null] : data;
        return out?.length % 3 ? [...out, null] : out;
    }

    const isCategorySelected = name =>
    {
        if(selectedSubcategory)
            return selectedSubcategory === name;
        return selectedCategories?.includes(name);
    }

    const renderItem = useCallback(({item}) => (
        <ChatGridItem
            navigation={navigation}
            group_chat={item?.custom ? item : undefined}
            business_item={!item?.custom ? item : undefined}
            onPress={(business, group_chat) =>
            {
                if(globals.user?.company && business?.company === globals.user?.company)
                {
                    buildBusinessLink(business?.id, business?.name, business?.icon).then(obj =>
                    {
                        if(obj)
                            Share.share(obj);
                    });
                }
                else
                {
                    navigation?.navigate("Chat", {
                        business: business,
                        group_chat: group_chat
                    });
                }
            }}
        />
    ),
    [styles, globals.user]);

    return (
        <View style={{flex: 1, backgroundColor: shared.background.backgroundColor}}>
            <View style={{flex: 0, flexGrow: 0, paddingTop: 15, paddingBottom: 5}}>
                <Animated.FlatList
                    ref={categoryRef}
                    horizontal={true}
                    decelerationRate='fast'
                    data={subcategories?.length ? subcategories : categories}
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item, index) => index}
                    key={subcategories?.length}
                    entering={subcategories?.length ? SlideInRight.duration(200) : SlideInLeft.duration(200)}
                    contentContainerStyle={{paddingHorizontal: wp(2), alignItems: 'center', justifyContent: 'center'}}
                    // ItemSeparatorComponent={() => <View style={{width: wp(2)}} />}
                    ListHeaderComponent={!subcategories?.length ? null :
                        <Button
                            size='sm'
                            type='clear'
                            onPress={clearCategories}
                            buttonStyle={{
                                marginLeft: 0,
                                marginRight: 0,
                                paddingLeft: 0,
                                paddingRight: 5,
                            }}
                            icon={{
                                size: 18,
                                color: 'black',
                                type: 'ionicon',
                                name: 'chevron-back'
                            }}
                        />
                    }
                    renderItem={({item}) => (
                        <Button
                            size="sm"
                            radius={0}
                            title={item}
                            type='clear'
                            onPress={() => subcategories?.length ? onSelectSubcategory(item) : onSelectCategory(item)}
                            // type={isCategorySelected(item) ? 'solid' : 'outline'}
                            titleStyle={{
                                fontSize: 15,
                                // fontWeight: '500',
                                color: 'black',
                                fontWeight: isCategorySelected(item) ? '600' : '400'
                                // color: isCategorySelected(item) ? shared.white.color : shared.greyOutline.color
                            }}
                            buttonStyle={{
                                borderWidth: 0,
                                borderRadius: 0,
                                marginRight: 10,
                                borderColor: 'black',
                                borderBottomWidth: isCategorySelected(item) ? 2 : 0,
                                // borderColor: isCategorySelected(item) ? shared.primary.color : shared.greyOutline.color,
                                // backgroundColor: isCategorySelected(item) ? shared.primary.color : shared.background.color
                            }}
                        />
                    )}
                />
            </View>
            <View style={{flex: 1, flexGrow: 1}}>
                <FlatList
                    ref={ref}
                    numColumns={3}
                    data={getData()}
                    extraData={{data: businesses}}
                    keyExtractor={(item, index) => item?.id}
                    contentContainerStyle={styles.contentContainer}
                    columnWrapperStyle={{justifyContent: 'space-evenly'}}
                    style={{width: '100%', backgroundColor: styles.contentContainer.backgroundColor}}
                    ItemSeparatorComponent={useCallback(() => <View style={{height: hp(1.5)}} />, [])}
                    renderItem={renderItem}
                    ListHeaderComponent={useCallback(() => (
                        isFiltered || customChats?.length <= 3 ? null :
                        <FlatList
                            ref={ref2}
                            horizontal
                            data={customChats}
                            renderItem={renderItem}
                            decelerationRate='fast'
                            extraData={{chats: customChats}}
                            style={{minHeight: ITEM_HEIGHT + 13}}
                            showsHorizontalScrollIndicator={false}
                            keyExtractor={(item, index) => item?.id}
                            contentContainerStyle={[styles.customChatsList]}
                            ItemSeparatorComponent={useCallback(() => <View style={{width: wp(2.5)}} />, [])}
                        />
                    ), [customChats, isFiltered])}
                />
            </View>
        </View>
    );
}

const useStyles = makeStyles(theme => ({
    contentContainer: {
        flexGrow: 1,
        paddingTop: 5,
        paddingBottom: 15,
        backgroundColor: theme.colors.background
    },
    customChatsList: {
        flexGrow: 1,
        paddingHorizontal: wp(2.5),
        backgroundColor: theme.colors.background
    }
}));