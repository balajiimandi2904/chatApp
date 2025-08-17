import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    mongoose.connection.on("connected", () =>
      console.log("database connected")
    );
    await mongoose.connect(`${process.env.MONGO_URL}/chatApp`);
  } catch (error) {
    console.log(error);
  }
};
