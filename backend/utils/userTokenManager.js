const Subscription = require("../models/Subscription");

const checkUserTokens = async (userId, requiredTokens = 0) => {
  try {
    if (!userId) {
      return { success: true, subscription: null };
    }

    const subscription = await Subscription.findOne({
      userId: userId,
      status: "active",
    });

    if (!subscription) {
      return {
        success: false,
        error: {
          status: 403,
          message: "No active subscription found",
        },
      };
    }

    if (subscription.expiresAt && new Date() > subscription.expiresAt) {
      return {
        success: false,
        error: {
          status: 403,
          message: "Subscription has expired",
        },
      };
    }

    const remainingTokens =
      subscription.tokensAllocated - subscription.tokensUsed;

    if (remainingTokens <= 0) {
      return {
        success: false,
        error: {
          status: 403,
          message: "Token limit reached. Please upgrade your plan.",
          data: {
            tokensAllocated: subscription.tokensAllocated,
            tokensUsed: subscription.tokensUsed,
            remainingTokens: remainingTokens,
          },
        },
      };
    }

    if (requiredTokens > 0 && remainingTokens < requiredTokens) {
      return {
        success: false,
        error: {
          status: 403,
          message: `Insufficient tokens. This operation requires ${requiredTokens} tokens, but you only have ${remainingTokens} remaining.`,
          data: {
            requiredTokens,
            remainingTokens,
            tokensAllocated: subscription.tokensAllocated,
            tokensUsed: subscription.tokensUsed,
          },
        },
      };
    }

    return {
      success: true,
      subscription,
      remainingTokens,
    };
  } catch (error) {
    console.error("Token check error:", error);
    return {
      success: false,
      error: {
        status: 500,
        message: "Error checking token availability",
      },
    };
  }
};

const deductUserTokens = async (
  userId,
  subscription,
  tokensUsed,
  usageData = {}
) => {
  try {
    if (!userId || !subscription || !tokensUsed) {
      return { success: true };
    }

    const result = await Subscription.findByIdAndUpdate(
      subscription._id,
      {
        $inc: {
          tokensUsed: tokensUsed,
        },
      },
      { new: true }
    );

    return { success: true };
  } catch (error) {
    console.error("Error deducting tokens:", error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  checkUserTokens,
  deductUserTokens,
};

