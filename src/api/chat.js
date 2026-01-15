import { addDoc, collection, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, setDoc, startAfter, updateDoc, where, increment, deleteDoc } from "firebase/firestore";
import { business_chat_map, chat_listener_map, database, firestore, getChatSeenRequests, getMessageLastFetched, group_chats, group_listener_map, group_seen, logEvent, messages, messagesLastVisible } from "api/firebase";
import { getAllEmployees, getAuthUID, getCurrentAuthUser, getUserByEmail, getUserData } from "api/auth";
import { getUserNotifToken, notifyServerNotification } from "api/push_notifications";
import { getCompany } from "api/company";
import { DB, DEFAULT_NAME, formatCardDetails } from "utils/global";
import { ref as refDB, update, get, onValue, set } from "firebase/database";

function newGroupId()
{
  return doc(collection(firestore, DB.groups))?.id;
}

export async function getGroupByID(id)
{
  if(!id)
  {
    console.log("getGroupByID: Invalid group id provided.");
    return;
  }
  id = id.toString();
  if(group_chats[id])
  {
    console.debug('getGroupById: retrieving from cache', id);
    return group_chats[id];
  }

  const data = await getDoc(doc(firestore, DB.groups, id));
  if(data?.exists())
  {
    group_chats[id] = data.data();
    return group_chats[id];
  }
  return null;
}

// get group chat object using business and customer id
export async function getGroupByBusiness(business_id, user_id = '')
{
  const id = user_id?.length ? user_id : getAuthUID();
  if(!id)
  {
    console.log("getGroupByBusiness: Invalid id provided.");
    return;
  }
  if(!business_id?.length)
  {
    console.log("getGroupByBusiness: Invalid business id provided.");
    return;
  }
  // checking in cache
  const key = `${business_id}_${id}`;
  const group_id = business_chat_map[key];
  if(group_id && group_chats[group_id])
  {
    console.debug('getGroupByBusiness: retrieving from cache', group_id);
    return group_chats[group_id];
  }
  const q = await query(
    collection(firestore, DB.groups),
    where("user_id", "==", id),
    where("business_id", "==", business_id)
  );
  const snapshot = await getDocs(q);
  const groups = snapshot?.docs?.map(doc => doc?.data());
  const out = groups?.length ? groups[0] : null;

  // cache results locally
  if(out?.id)
  {
    business_chat_map[key] = out?.id;
    group_chats[out?.id] = out;
  }
  return out;
}

export async function getCustomGroupChats(email)
{
  if(!email?.length)
    return [];
  var ref = collection(firestore, DB.groups);
  const q = query(ref, where("members", "array-contains", email));
  const snapshot = await getDocs(q);
  const out = snapshot?.docs?.map(doc => doc?.data());
  return out || [];
}

// create a new group chat between current user and business_id
// only customers call this function because businesses initiate chats to users
export async function createGroup(
  business_id,
  company_id,
  initial_message = ''
)
{
  const uid = getAuthUID();
  if(!uid)
  {
    console.log("createGroup: id is null");
    return;
  }
  const group_id = newGroupId();
  const data = {
    id: group_id,
    user_id: uid,
    group_id: group_id,
    company_id: company_id,
    business_id: business_id,
    recent_text: initial_message,
    recent_text_sent_at: Date.now(),
    recent_text_sender_id: uid,
    total_messages: 0,
    created: Date.now()
  };
  await setDoc(doc(firestore, DB.groups, group_id), data);
  group_chats[group_id] = data;
  return data;
}

export async function createCommunity(
  business_id,
  company_id,
  initial_message = ''
)
{
  const data = {
    id: business_id,
    company_id: company_id,
    group_id: business_id,
    business_id: business_id,
    community_id: business_id,
    recent_text: initial_message,
    recent_text_sent_at: Date.now(),
    recent_text_sender_id: '',
    total_messages: 0,
    created: Date.now()
  };
  await setDoc(doc(firestore, DB.groups, business_id), data);
  group_chats[business_id] = data;
  return data;
}

function listenToChanges(
  query,
  setAdded,
  setRemoved,
  cache_id = '',
  log = 'listenToChanges'
)
{
  if(cache_id?.length && group_listener_map[cache_id])
  {
    return group_listener_map[cache_id];
  }
  const unsub = onSnapshot(query, snapshot =>
  {
    snapshot?.docChanges()?.forEach(change =>
    {
      if(change?.type === "added" || change?.type === "modified")
      {
        const data = change?.doc?.data();
        if(data)
        {
          if(setAdded)
            setAdded(data);
          // console.log(`-> ${log}: New group`, data);
        }
      }
      else if(change?.type === "removed")
      {
        const data = change?.doc?.data();
        if(data)
        {
          if(setRemoved)
            setRemoved(data);
          console.log(`-> ${log}: Deleted group ${data}`);
        }
      }
    });
  });
  if(cache_id?.length)
    group_listener_map[cache_id] = unsub;
  return unsub;
}

const handleAdded = (data, setAdded) =>
{
  if(data?.id)
  {
    if(data?.user_id && data?.business_id)
    {
      const key = `${data?.business_id}_${data?.user_id}`;
      business_chat_map[key] = data?.id;
    }
    group_chats[data?.id] = data;
    if(setAdded)
      setAdded(data);
  }
}

const handleRemoved = (data, setRemoved) =>
{
  if(data?.id)
  {
    if(data?.user_id && data?.business_id)
    {
      const key = `${data?.business_id}_${data?.user_id}`;
      if(business_chat_map[key])
        delete business_chat_map[key];
    }
    if(group_chats[data?.id])
      delete group_chats[data?.id];
    if(setRemoved)
      setRemoved(data);
  }
}

// for employees to listen to business chats
export async function listenForBusinessChats(setAdded, setRemoved, cache_id = '')
{
  const id = getAuthUID();
  if(!id)
  {
    console.log("listenForBusinessChats: id is null");
    return;
  }
  const user = await getUserData(id);
  if(!user)
  {
    console.log("listenForBusinessChats: user data not found");
    return;
  }

  // Check if user has a company association (business owner) or is admin
  if(!user?.company && user?.type !== 'admin')
  {
    console.log("listenForBusinessChats: user is not a business owner or admin");
    return;
  }

  const company = await getCompany(user?.company);
  console.log("listenForBusinessChats: Listening to business chats of " + company?.id);

  var q = null;
  if(user?.type === 'admin')
  {
    q = query(
      collection(firestore, DB.groups),
      orderBy("recent_text_sent_at", "desc"),
      limit(500)
    );
  }
  // For business owners (when user?.type !== 'admin' and company?.id exists):
  //   First, we get all businesses owned by the company
  // We create two queries:
  // One for company-level chats (where company_id matches)
  // One for business-user chats (where business_id is in the list of company's businesses)
  // We execute both queries and merge their results
  // Finally, we create a new query that listens to changes for all these chats using the in operator
  else if(company?.id)
  {
    // Get all businesses owned by this company
    const businessesQuery = query(
      collection(firestore, DB.businesses),
      where("company_id", "==", company?.id)
    );
    const businessesSnapshot = await getDocs(businessesQuery);
    const businessIds = businessesSnapshot.docs.map(doc => doc.id);

    if (!businessIds.length) {
      console.log("No businesses found for company:", company?.id);
      // Fallback to just company-level chats
      q = query(
        collection(firestore, DB.groups),
        where("company_id", "==", company?.id),
        orderBy("recent_text_sent_at", "desc"),
        limit(500)
      );
    } else {
      // Query for both company-level chats and business-user chats
      const companyChatsQuery = query(
        collection(firestore, DB.groups),
        where("company_id", "==", company?.id),
        orderBy("recent_text_sent_at", "desc"),
        limit(500)
      );

      // Create a second query for business-user chats
      const businessChatsQuery = query(
        collection(firestore, DB.groups),
        where("business_id", "in", businessIds),
        orderBy("recent_text_sent_at", "desc"),
        limit(500)
      );

      try {
        // Combine both queries
        const [companyChats, businessChats] = await Promise.all([
          getDocs(companyChatsQuery),
          getDocs(businessChatsQuery)
        ]);

        // Merge the results
        const allChats = new Set();
        companyChats.docs.forEach(doc => allChats.add(doc.data()));
        businessChats.docs.forEach(doc => allChats.add(doc.data()));

        const chatIds = Array.from(allChats).map(chat => chat.id);
        
        if (chatIds.length === 0) {
          // If no chats found, return empty query
          q = query(
            collection(firestore, DB.groups),
            where("id", "==", "none"),
            limit(1)
          );
        } else {
          // Create a new query that will listen to changes for all these chats
          q = query(
            collection(firestore, DB.groups),
            where("id", "in", chatIds),
            orderBy("recent_text_sent_at", "desc"),
            limit(500)
          );
        }
      } catch (error) {
        console.error("Error fetching chats:", error);
        // Fallback to just company-level chats
        q = query(
          collection(firestore, DB.groups),
          where("company_id", "==", company?.id),
          orderBy("recent_text_sent_at", "desc"),
          limit(500)
        );
      }
    }
  }
  return listenToChanges(
    q,
    data => handleAdded(data, setAdded),
    data => handleRemoved(data, setRemoved),
    cache_id,
    "listenForBusinessChats"
  );
}

export function listenToGroup(group_id, setAdded, setRemoved, cache_id)
{
  if(!group_id?.length)
    return;
  const q = query(
    collection(firestore, DB.groups),
    where("id", "==", group_id),
    limit(1)
  );
  return listenToChanges(
    q,
    data => handleAdded(data, setAdded),
    data => handleRemoved(data, setRemoved),
    cache_id,
    "listenToGroup"
  );
}

// for users to listen to chats
export function listenForGroups(setAdded, setRemoved, cache_id = '')
{
  const id = getAuthUID();
  if(!id?.length)
  {
    console.log("listenForGroups: id is null");
    return;
  }
  console.log("listenForGroups: Listening to groups of " + id);

  const q = query(
    collection(firestore, DB.groups),
    where("user_id", "==", id),
    orderBy("recent_text_sent_at", "desc"),
    limit(500)
  );
  return listenToChanges(
    q,
    data => handleAdded(data, setAdded),
    data => handleRemoved(data, setRemoved),
    cache_id,
    "listenForGroups"
  );
}

// for employees to listen to community chats
export function listenForCommunities(community_id, setAdded, setRemoved)
{
  if(!community_id?.length)
  {
    console.log("listenForCommunities: community_id is null");
    return;
  }
  console.log("listenForCommunities: Listening to community chat of " + community_id);

  const q = query(
    collection(firestore, DB.groups),
    where("community_id", "==", community_id),
    orderBy("recent_text_sent_at", "desc"),
    limit(500)
  );
  return listenToChanges(
    q,
    data => handleAdded(data, setAdded),
    data => handleRemoved(data, setRemoved),
    community_id,
    "listenForCommunities"
  );
}

export function getLastFetchedTimestamp(group_id)
{
  if(!group_id)
  {
    console.log("getLastFetchedTimestamp: invalid group id provided.");
    return 0;
  }
  return getMessageLastFetched[group_id] || 0;
}

export function getCachedMessages(group_id, setLastVisible)
{
  if(!group_id || !messagesLastVisible[group_id])
  {
    console.log("getCachedMessages: no cached messages found for " + group_id);
    return [];
  }
  console.debug("getCachedMessages: returning cached messages for " + group_id);

  if(setLastVisible)
    setLastVisible(messagesLastVisible[group_id]);

  return messages[group_id] || [];
}

// to listen to any new messages added to group_id
export function listenForMessages(group_id, setIncomingMessage)
{
  const uid = getAuthUID();
  if(!uid || !group_id)
  {
    console.log("listenForMessages: id is null");
    return;
  }
  group_id = group_id.toString();

  if(chat_listener_map[group_id])
  {
    console.log("listenForMessages: listener already attached to group:", group_id);
    return chat_listener_map[group_id];
  }
  console.log("listenForMessages: Listening to chat group:", group_id);

  // all documents that match the query are fetched at first call
  // so we query using Date to avoid fetching old messages
  const q = query(collection(collection(firestore, DB.messages), group_id, DB.messages),
    where("sent_at", ">", getLastFetchedTimestamp(group_id) || Date.now()));

  const unsubscribe = onSnapshot(q, snapshot =>
  {
    snapshot?.docChanges()?.forEach(change =>
    {
      if(change?.type === "added")
      {
        var data = change?.doc?.data();
        formatCardDetails(data);
        data = {...data, createdAt: data?.createdAt?.toDate()};
        if(data && data?.sender_id !== uid)
        {
          setIncomingMessage(data);
          console.log("-> listenForMessages: New message added to", group_id);
          getMessageLastFetched[group_id] = Math.max(data?.sent_at || 0, getLastFetchedTimestamp(group_id));
          
          const curr = messages[group_id] || [];
          if(!curr.find(obj => obj?._id === data?._id))
            messages[group_id] = [data, ...curr];
        }
      }
    });
  });
  chat_listener_map[group_id] = unsubscribe;
  return unsubscribe;
}

// used for remembering when the user has last seen the chat
export async function seenChat(group_id, seen_msg_index = -1)
{
  const uid = getAuthUID();
  if(!uid)
  {
    console.log('seenChat: uid is null');
    return;
  }
  if(!group_id)
  {
    console.log('seenChat: group id is null');
    return;
  }
  group_id = group_id?.toString();
  const ref = doc(collection(collection(firestore, DB.seen_groups), uid, DB.seen_groups), group_id);
  const data = {
    user_id: uid,
    id: group_id,
    group_id: group_id,
    seen_time: Date.now(),
    seen_msg_index: seen_msg_index
  };
  group_seen[group_id] = data;
  await setDoc(ref, data);
  return data;
}

export async function getChatSeen(group_id)
{
  const uid = getAuthUID();
  if(!uid)
  {
    console.log('getChatSeen: uid is null');
    return;
  }
  if(!group_id)
  {
    console.log('getChatSeen: group id is null');
    return;
  }
  group_id = group_id.toString();

  if(getChatSeenRequests[group_id])
  {
    console.debug("getChatSeen: waiting for outstanding request for " + group_id);
    return await getChatSeenRequests[group_id];
  }
  if(group_seen[group_id])
  {
    console.debug('getChatSeen: retrieving from cache', group_id);
    return group_seen[group_id];
  }

  getChatSeenRequests[group_id] = new Promise((resolve, reject) =>
  {
    const ref = doc(collection(collection(firestore, DB.seen_groups), uid, DB.seen_groups), group_id);
    getDoc(ref).then(data =>
    {
      if(data?.exists())
      {
        const out = data?.data();
        if(out?.group_id)
          group_seen[out?.group_id] = out;
        else
          console.warn("Chat seen object group id is null");
        resolve(out);
      }
      else
      {
        resolve(null);
      }
    }).finally(() =>
    {
      delete getChatSeenRequests[group_id];
      getChatSeenRequests[group_id] = null;
    });
  });
  return await getChatSeenRequests[group_id];
}

async function notifyEmployees(company_id, body_text, data)
{
  if(!company_id || !data)
  {
    console.log("notifyEmployees: invalid company id or data");
    return;
  }
  const users = await getAllEmployees(company_id);
  const promises = [];
  for(var i = 0; i < users?.length; i++)
  {
    if(!users[i]?.id)
      console.log("notifyEmployees: invalid employee account", users[i]);
    else
      promises.push(getUserNotifToken(users[i]?.id));
  }
  const tokens = await Promise.all(promises);
  console.log("notifyEmployees: notifying employees with tokens", tokens);
  for(var i = 0; i < tokens?.length; i++)
  {
    notifyServerNotification(tokens[i], body_text, data);
  }
}

async function notifyChatMembers(group, body_text, data)
{
  const usersPromises = [];
  const tokenPromises = [];
  for(var i = 0; i < group?.members?.length; i++)
  {
    if(group?.members[i])
      usersPromises.push(getUserByEmail(group?.members[i]));
  }
  const users = await Promise.all(usersPromises);
  for(var i = 0; i < users?.length; i++)
  {
    if(users[i]?.id && users[i]?.id !== getAuthUID())
      tokenPromises.push(getUserNotifToken(users[i]?.id));
  }
  const tokens = await Promise.all(tokenPromises);
  for(var i = 0; i < tokens?.length; i++)
  {
    notifyServerNotification(tokens[i], body_text, data);
  }
}

async function notifyCustomer(group_id, body_text, data)
{
  const group = await getGroupByID(group_id);
  if(!group)
  {
    console.log('notifyCustomer: group not found', group_id);
    return;
  }
  if(group?.custom)
  {
    notifyChatMembers(group, body_text, data);
    return;
  }
  if(!group?.user_id)
  {
    console.log('notifyCustomer: customer not found', group);
    return;
  }
  const token = await getUserNotifToken(group?.user_id);
  notifyServerNotification(token, body_text, data);
}

export async function sendMessage(_id, createdAt, text, user, group_id, company_id = '', quickReplies = null, cipher = null)
{
  if(!user?._id)
    return;
  if(!_id)
  {
    console.log("sendMessage: id is null: " + _id);
    return;
  }
  if(!group_id)
  {
    console.log("sendMessage: group not found");
    return;
  }
  _id = _id.toString();
  group_id = group_id.toString();
  text = text?.toString()?.trim();
  console.log("-> sendMessage: Sending message by user:", user?._id, "to group:", group_id);
  
  // Some namings were changed to simplify integrating the Gifted Chat library
  const data = {
    _id: _id,
    group_id: group_id,
    sent_at: Date.parse(createdAt),
    createdAt: createdAt,
    sender_id: user?._id,
    text: text,
    user: user,
  };
  if(quickReplies)
    data["quickReplies"] = quickReplies;
  if(cipher)
    data["cipher"] = cipher;
  const name = getCurrentAuthUser()?.displayName;
  const my_name = name?.length ? `${name}: ` : '';
  const body_text = `${my_name}${text}`;
  try
  {
    const promises = [
      addDoc(collection(collection(firestore, DB.messages), group_id, DB.messages), data),
      updateDoc(doc(firestore, DB.groups, group_id), {
        recent_text: text,
        recent_text_sent_at: Date.parse(createdAt),
        recent_text_sender_id: user?._id,
        total_messages: increment(1)
      }),
      company_id 
      ? notifyEmployees(company_id, body_text, data)
      : notifyCustomer(group_id, body_text, data)
    ];
    await Promise.all(promises);
    await logEvent('send_message', {id: group_id?.slice(0, 50)});
  }
  catch(e)
  {
    console.log(e);
  }
  if(messages[group_id]?.length && !messages[group_id]?.find(obj => obj?._id === data?._id))
  {
    messages[group_id] = [data, ...messages[group_id]];
  }
  return data;
}

export async function getMessages(group_id, lastVisible = null, setLastVisible = null)
{
  if(!group_id)
  {
    console.log("getMessages: Group ID is null.");
    return;
  }
  group_id = group_id.toString();
  const lastFetched = getLastFetchedTimestamp(group_id);
  const group = await getGroupByID(group_id);
  if(!group)
  {
    console.log("getMessages: Group is null");
    return;
  }

  // when mounting the screen, check if new messages received since last fetch
  if(!lastVisible && group?.recent_text_sent_at <= lastFetched)
  {
    return getCachedMessages(group_id, setLastVisible);
  }
  
  var q = null;
  const ref = collection(collection(firestore, DB.messages), group_id, DB.messages);
  if(lastVisible)
  {
    q = query(ref,
      orderBy("sent_at", "desc"),
      startAfter(lastVisible),
      limit(25));
  }
  else
  {
    q = query(ref, orderBy("sent_at", "desc"), limit(25));
  }

  console.log("-> getMessages: Getting messages for", group_id);
  const snapshot = await getDocs(q);
  const tmp = snapshot?.docs;
  var out = tmp?.map(doc => {
    var obj = doc?.data();
    formatCardDetails(obj);
    return {...obj, createdAt: obj?.createdAt?.toDate()};
  });

  if(setLastVisible)
  {
    if(tmp?.length)
      setLastVisible(tmp[tmp?.length - 1]);
    else
      setLastVisible(lastVisible);
  }

  if(!lastVisible && out)
  {
    // if the user loads many messages and leaves the screen, this design will
    // only show the latest 20 messages and update only if the timestamp is higher
    messages[group_id] = out;
    messagesLastVisible[group_id] = tmp[tmp?.length - 1];
  }
  // this way we can avoid fetching again with the same timestamp
  getMessageLastFetched[group_id] = group?.recent_text_sent_at || Date.now();
  return out;
}

export async function deleteGroupChat(group_id)
{
  if(!group_id || !getAuthUID())
    return;
  const ref = collection(collection(firestore, DB.messages), group_id, DB.messages);
  const snapshot = await getDocs(ref);
  const ids = snapshot?.docs?.map(doc => doc?.id);
  for(var i = 0; i < ids?.length; i++)
  {
    if(ids[i]?.length)
      deleteDoc(doc(ref, ids[i]));
  }
  deleteDoc(doc(firestore, DB.groups, group_id));
}

// fetch user data about each message and attach it to message
export async function embedUserDataOnMessages(msgs)
{
  var promises = [];
  for(var i = 0; i < msgs?.length; i++)
  {
    promises.push(getUserData(msgs[i]?.user?._id));
  }
  const users = await Promise.all(promises);
  if(users?.length !== msgs?.length)
    return;
  for(var i = 0; i < msgs?.length; i++)
  {
    if(!users[i] || !msgs[i])
      continue;
    var name = users[i]?.displayName || DEFAULT_NAME;
    if(users[i]?.type === "employee")
    {
      const company = await getCompany(users[i]?.company);
      name = company?.name || DEFAULT_NAME;
    }
    msgs[i].user = {
      _id: users[i]?.uid,
      name: name,
      avatar: users[i]?.photoURL
    }
  }
  console.log(`Fetched ${msgs.length} messages`);
  return msgs;
}

export async function processIncomingMessage(incomingMessage)
{
  if(!incomingMessage)
    return;
  const user = await getUserData(incomingMessage?.sender_id);
  if(!user)
  {
    console.log("Sender not found for incoming message:", incomingMessage?.sender_id);
  }
  else
  {
    console.log("Message from: " + incomingMessage?.sender_id);
    var name = user?.displayName || DEFAULT_NAME;
    if(user?.type === "employee")
    {
      const company = await getCompany(user?.company);
      name = company?.name || DEFAULT_NAME;
    }
    incomingMessage.user = {
      _id: user?.uid,
      name: name,
      avatar: user?.photoURL
    };
  }
  return incomingMessage;
}

export async function setLocationOnGroup(group_id, lon, lat, expired = false)
{
  const id = getAuthUID();
  if(id?.length)
  {
    await set(refDB(database, `${DB.locations}/${id}/${group_id}`), {
      location: {
        lon: lon,
        lat: lat,
        expired: expired,
        timestamp: Date.now()
      }
    });
    console.log(`Saved user ${id} location for group ${group_id}`);
  }
}

export async function listenForLocationOnGroup(group_id, onData, user_id = '')
{
  if(!group_id?.length)
    return;
  if(!user_id?.length)
    user_id = getAuthUID();
  if(user_id?.length)
  {
    onValue(refDB(database, `${DB.locations}/${user_id}/${group_id}`), snapshot =>
    {
      if(snapshot && snapshot.val() && snapshot.val()?.location)
        onData(snapshot.val()?.location);
    });
  }
  return '';
}