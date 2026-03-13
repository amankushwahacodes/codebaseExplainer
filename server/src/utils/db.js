import mongoose from "mongoose";

const connectDb = async()=>{
    try{
        await mongoose.connect(process.env.MONGO_URI,{
            dbName : 'codebase-explainer'
        });
        console.log("MongoDB connected");
    }
    catch(err){
        console.log(err);
        process.exit(1);
    }
}

export default connectDb;