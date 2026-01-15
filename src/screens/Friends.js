import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { Divider, Text, makeStyles } from '@rneui/themed';
import React, { useCallback, useContext, useMemo, useRef } from 'react';
import GlobalContext from 'contexts/GlobalContext';
import { sharedStyles } from 'utils/SharedStyles';
import { useScrollToTop } from '@react-navigation/native';
import { FlatList } from 'react-native-gesture-handler';
import Animated, { Layout, ZoomIn, ZoomOut } from 'react-native-reanimated';
import ChatHorizontalItem from 'components/Chat/ChatHorizontalItem';
import ChatListItem from 'components/Chat/ChatListItem';
import ChatGridItem from 'components/Chat/ChatGridItem';
import { View } from 'react-native';

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

export default function Friends({navigation})
{
    const listRef = useRef();
    const gridRef = useRef();
    const recentListRef = useRef();
    const recentGridRef = useRef();
    const styles = useStyles();
    const shared = sharedStyles();
    const globals = useContext(GlobalContext);

    useScrollToTop(listRef);
    useScrollToTop(gridRef);
    useScrollToTop(recentListRef);
    useScrollToTop(recentGridRef);

    const renderCell = useCallback(props => (
        <Animated.View
            {...props}
            entering={ZoomIn}
            exiting={ZoomOut}
            layout={Layout.springify()}
        />
    ), []);

    const ListEmptyComponent = useCallback(() => (
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
            <Text style={{fontSize: 22, fontWeight: '500', margin: 10, textAlign: 'center'}}>
                Empty chat list
            </Text>
            <Text style={{fontSize: 18, lineHeight: 26, marginHorizontal: 20, textAlign: 'center'}}>
                Your conversations with businesses will be shown here.
            </Text>
        </View>
    ), []);

    const ListHeaderComponent = useMemo(() => (
        <FlatList
            ref={recentGridRef}
            data={globals.groups?.filter(obj => !obj?.community_id)}
            horizontal={true}
            windowSize={5}
            initialNumToRender={5}
            maxToRenderPerBatch={10}
            decelerationRate='fast'
            directionalLockEnabled={true}
            showsHorizontalScrollIndicator={false}
            extraData={{data: globals.groups}}
            renderItem={({item}) => <ChatHorizontalItem group={item} navigation={navigation} />}
            ItemSeparatorComponent={() => <View style={{width: wp('5%')}} />}
            contentContainerStyle={{
                paddingBottom: hp('1%'),
                paddingHorizontal: wp('5%'),
                backgroundColor: 'transparent'
            }}
        />
    ), [globals.groups]);

    return (
        globals.chatDisplayAsList
        ?
        <AnimatedFlatList
            key="list"
            ref={listRef}
            data={globals.groups}
            CellRendererComponent={renderCell}
            keyExtractor={(item, _) => `${item?.id}`}
            contentContainerStyle={styles.container}
            style={{backgroundColor: styles.container.backgroundColor}}
            ItemSeparatorComponent={() => <Divider style={{margin: 15}} />}
            extraData={{data: globals.groups}}
            ListEmptyComponent={ListEmptyComponent}
            // ListHeaderComponent={ListHeaderComponent}
            renderItem={({item}) => (
                <ChatListItem
                    group_chat={item}
                    navigation={navigation}
                />   
            )}
        />
        :
        <AnimatedFlatList
            key="grid"
            ref={gridRef}
            numColumns={3}
            data={globals.groups?.length % 3
                ? [...globals.groups, null, null] // to align left in an evenly-spaced row
                : globals.groups
            }
            CellRendererComponent={renderCell}
            keyExtractor={(item, _) => `${item?.id}`}
            contentContainerStyle={styles.container}
            columnWrapperStyle={{justifyContent: 'space-evenly'}}
            style={{backgroundColor: styles.container.backgroundColor}}
            ItemSeparatorComponent={() => <View style={{height: hp(1.5)}} />}
            extraData={{data: globals.groups}}
            ListEmptyComponent={ListEmptyComponent}
            // ListHeaderComponent={ListHeaderComponent}
            renderItem={({item}) => (
                <ChatGridItem
                    group_chat={item}
                    navigation={navigation}
                />
            )}
        />
    );
}

const useStyles = makeStyles(theme => ({
    container: {
        flexGrow: 1,
        paddingVertical: 15,
        backgroundColor: theme.colors.background
    }
}));