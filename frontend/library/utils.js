// frontend/library/utils.js

// Date/time formatting utilities (client-side only)
export const formatMessageTime = (dateString) => {
  const date = new Date(dateString);

  // Format as HH:MM AM/PM
  let hours = date.getHours();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12; // Convert 0 to 12
  const minutes = date.getMinutes().toString().padStart(2, "0");

  return `${hours}:${minutes} ${ampm}`;
};

// Additional formatting function
export const formatMessageTimeWithDate = (dateString) => {
  const messageDate = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (messageDate.toDateString() === today.toDateString()) {
    return formatMessageTime(dateString);
  } else if (messageDate.toDateString() === yesterday.toDateString()) {
    return `Yesterday at ${formatMessageTime(dateString)}`;
  } else {
    return `${messageDate.toLocaleDateString()} at ${formatMessageTime(
      dateString
    )}`;
  }
};
